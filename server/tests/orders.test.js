import crypto from "crypto";
import request from "supertest";
import {
  describe,
  it,
  expect,
  beforeAll,
  afterAll,
  beforeEach,
  afterEach,
  vi,
} from "vitest";
import app from "../src/app.js";
import razorpay from "../src/config/razorpay.js";
import Product from "../src/models/product.model.js";
import Cart from "../src/models/cart.model.js";
import Order from "../src/models/order.model.js";
import {
  connectTestDB,
  clearTestDB,
  closeTestDB,
  createUser,
  createProduct,
  VALID_SHIPPING_ADDRESS,
} from "./testDb.js";

const signRazorpayPayment = (orderId, paymentId) =>
  crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

const signRazorpayWebhook = (rawPayload) =>
  crypto
    .createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET)
    .update(rawPayload)
    .digest("hex");

async function addItemToCart(authHeader, product, variantIndex = 0, quantity = 1) {
  const res = await request(app)
    .post("/api/cart/items")
    .set("Authorization", authHeader)
    .send({
      productId: product._id,
      variantId: product.variants[variantIndex]._id,
      quantity,
    });
  expect(res.status).toBe(200);
}

beforeAll(async () => {
  await connectTestDB();
});

beforeEach(async () => {
  await clearTestDB();
});

afterEach(() => {
  vi.restoreAllMocks();
});

afterAll(async () => {
  await closeTestDB();
});

describe("Orders, Razorpay, Webhook & Inventory Integrity API", () => {
  it("creates a COD order, deducts stock, increments soldCount, and clears the cart", async () => {
    const { user, authHeader } = await createUser();
    const product = await createProduct({
      variants: [{ label: "250g", price: 499, stock: 5 }],
    });

    await addItemToCart(authHeader, product, 0, 2);

    const res = await request(app)
      .post("/api/orders")
      .set("Authorization", authHeader)
      .send({
        shippingAddress: VALID_SHIPPING_ADDRESS,
        paymentMethod: "cod",
      });

    expect(res.status).toBe(201);
    expect(res.body.order.paymentMethod).toBe("cod");
    expect(res.body.order.status).toBe("Processing");
    expect(res.body.order.paymentStatus).toBe("Pending");
    expect(res.body.order.totalAmount).toBe(998);
    expect(res.body.order.items[0].stockDeducted).toBe(true);

    const updatedProduct = await Product.findById(product._id);
    expect(updatedProduct.variants[0].stock).toBe(3);
    expect(updatedProduct.soldCount).toBe(2);

    const cart = await Cart.findOne({ user: user._id });
    expect(cart.items).toHaveLength(0);
  });

  it("prevents overselling when two users place concurrent COD orders for the last unit", async () => {
    const userA = await createUser({ email: "buyer-a@kadak.test" });
    const userB = await createUser({ email: "buyer-b@kadak.test" });
    const scarceProduct = await createProduct({
      name: "Last Bag Reserve",
      variants: [{ label: "250g", price: 650, stock: 1 }],
    });

    await addItemToCart(userA.authHeader, scarceProduct, 0, 1);
    await addItemToCart(userB.authHeader, scarceProduct, 0, 1);

    const [resA, resB] = await Promise.all([
      request(app)
        .post("/api/orders")
        .set("Authorization", userA.authHeader)
        .send({ shippingAddress: VALID_SHIPPING_ADDRESS, paymentMethod: "cod" }),
      request(app)
        .post("/api/orders")
        .set("Authorization", userB.authHeader)
        .send({ shippingAddress: VALID_SHIPPING_ADDRESS, paymentMethod: "cod" }),
    ]);

    const statuses = [resA.status, resB.status].sort((a, b) => a - b);
    expect(statuses).toEqual([201, 409]);

    const afterProduct = await Product.findById(scarceProduct._id);
    expect(afterProduct.variants[0].stock).toBe(0);
    expect(afterProduct.soldCount).toBe(1);
  });

  it("rolls back already-reserved stock if a later item fails atomic reservation during COD checkout", async () => {
    const { authHeader } = await createUser();
    const firstProduct = await createProduct({
      name: "First Bag",
      variants: [{ label: "250g", price: 300, stock: 5 }],
    });
    const secondProduct = await createProduct({
      name: "Second Bag",
      variants: [{ label: "250g", price: 400, stock: 2 }],
    });

    await addItemToCart(authHeader, firstProduct, 0, 2);
    await addItemToCart(authHeader, secondProduct, 0, 1);

    // Let item 1 actually deduct in MongoDB, then simulate item 2 losing a stock race
    const realUpdateOne = Product.updateOne.bind(Product);
    let reservationCalls = 0;
    vi.spyOn(Product, "updateOne").mockImplementation((filter, update, opts) => {
      if (filter?.variants?.$elemMatch) {
        reservationCalls += 1;
        if (reservationCalls === 2) {
          return Promise.resolve({ modifiedCount: 0 });
        }
      }
      return realUpdateOne(filter, update, opts);
    });

    const res = await request(app)
      .post("/api/orders")
      .set("Authorization", authHeader)
      .send({ shippingAddress: VALID_SHIPPING_ADDRESS, paymentMethod: "cod" });

    expect(res.status).toBe(409);

    // Item 1 must be fully restored to its original stock and soldCount
    const reloadedFirst = await Product.findById(firstProduct._id);
    expect(reloadedFirst.variants[0].stock).toBe(5);
    expect(reloadedFirst.soldCount).toBe(0);
  });

  it("verifies Razorpay payment idempotently and never leaks razorpaySignature in API responses", async () => {
    const { authHeader } = await createUser();
    const product = await createProduct({
      variants: [{ label: "250g", price: 550, stock: 6 }],
    });
    await addItemToCart(authHeader, product, 0, 2);

    const mockRzpId = "order_test_999001";
    const createSpy = vi.spyOn(razorpay.orders, "create").mockResolvedValue({
      id: mockRzpId,
      amount: 110000,
      currency: "INR",
    });

    // 1. Create pending online order
    const createRes = await request(app)
      .post("/api/orders")
      .set("Authorization", authHeader)
      .send({ shippingAddress: VALID_SHIPPING_ADDRESS });

    expect(createRes.status).toBe(201);
    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({ amount: 110000, currency: "INR" })
    );
    expect(createRes.body.keyId).toBe(process.env.RAZORPAY_KEY_ID);
    expect(createRes.body.order.paymentStatus).toBe("Pending");

    // Stock should not be deducted before payment is verified
    expect((await Product.findById(product._id)).variants[0].stock).toBe(6);

    // 2. Reject tampered signature
    const badVerify = await request(app)
      .post("/api/orders/verify")
      .set("Authorization", authHeader)
      .send({
        razorpay_order_id: mockRzpId,
        razorpay_payment_id: "pay_test_123",
        razorpay_signature: "0".repeat(64),
      });
    expect(badVerify.status).toBe(400);
    expect(badVerify.body.message).toBe("Invalid payment signature");

    // 3. Accept valid HMAC signature
    const paymentId = "pay_test_valid_1";
    const validSignature = signRazorpayPayment(mockRzpId, paymentId);

    const verifyRes = await request(app)
      .post("/api/orders/verify")
      .set("Authorization", authHeader)
      .send({
        razorpay_order_id: mockRzpId,
        razorpay_payment_id: paymentId,
        razorpay_signature: validSignature,
      });

    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.message).toBe("Payment verified");
    expect(verifyRes.body.order.paymentStatus).toBe("Paid");
    expect(verifyRes.body.order.status).toBe("Processing");
    expect(verifyRes.body.order.paymentInfo.razorpaySignature).toBeUndefined();

    // Stock deducted once and cart cleared
    expect((await Product.findById(product._id)).variants[0].stock).toBe(4);

    // 4. Duplicate verify call is idempotent (no second stock deduction)
    const repeatVerify = await request(app)
      .post("/api/orders/verify")
      .set("Authorization", authHeader)
      .send({
        razorpay_order_id: mockRzpId,
        razorpay_payment_id: paymentId,
        razorpay_signature: validSignature,
      });
    expect(repeatVerify.status).toBe(200);
    expect(repeatVerify.body.message).toBe("Payment already verified");
    expect((await Product.findById(product._id)).variants[0].stock).toBe(4);

    // 5. Neither GET /api/orders/my nor GET /api/orders/:id exposes razorpaySignature
    const myOrdersRes = await request(app)
      .get("/api/orders/my")
      .set("Authorization", authHeader);
    expect(myOrdersRes.status).toBe(200);
    expect(
      myOrdersRes.body.orders[0].paymentInfo.razorpaySignature
    ).toBeUndefined();

    const detailRes = await request(app)
      .get(`/api/orders/${createRes.body.order._id}`)
      .set("Authorization", authHeader);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.paymentInfo.razorpaySignature).toBeUndefined();

    // Confirm signature was actually persisted in MongoDB (hidden by select: false)
    const dbOrder = await Order.findById(createRes.body.order._id).select(
      "+paymentInfo.razorpaySignature"
    );
    expect(dbOrder.paymentInfo.razorpaySignature).toBe(validSignature);
  });

  it("processes Razorpay webhooks securely, idempotently, and never downgrades Paid orders", async () => {
    const { authHeader } = await createUser();
    const product = await createProduct({
      variants: [{ label: "250g", price: 400, stock: 5 }],
    });
    await addItemToCart(authHeader, product, 0, 1);

    const mockRzpId = "order_wh_555";
    vi.spyOn(razorpay.orders, "create").mockResolvedValue({
      id: mockRzpId,
      amount: 40000,
      currency: "INR",
    });

    const createRes = await request(app)
      .post("/api/orders")
      .set("Authorization", authHeader)
      .send({ shippingAddress: VALID_SHIPPING_ADDRESS });
    const orderId = createRes.body.order._id;

    const capturedRaw = JSON.stringify({
      event: "payment.captured",
      payload: {
        payment: {
          entity: {
            id: "pay_wh_001",
            order_id: mockRzpId,
            amount: 40000,
          },
        },
      },
    });

    // Reject bad webhook signature
    const badWh = await request(app)
      .post("/api/orders/webhook")
      .set("Content-Type", "application/json")
      .set("x-razorpay-signature", "bad_signature")
      .send(capturedRaw);
    expect(badWh.status).toBe(400);

    // Valid payment.captured marks order Paid and deducts stock once
    const validSig = signRazorpayWebhook(capturedRaw);
    const okWh = await request(app)
      .post("/api/orders/webhook")
      .set("Content-Type", "application/json")
      .set("x-razorpay-signature", validSig)
      .send(capturedRaw);
    expect(okWh.status).toBe(200);

    let reloaded = await Order.findById(orderId);
    expect(reloaded.paymentStatus).toBe("Paid");
    expect(reloaded.status).toBe("Processing");
    expect((await Product.findById(product._id)).variants[0].stock).toBe(4);

    // Replay the exact same webhook -> stock must stay at 4
    const replayWh = await request(app)
      .post("/api/orders/webhook")
      .set("Content-Type", "application/json")
      .set("x-razorpay-signature", validSig)
      .send(capturedRaw);
    expect(replayWh.status).toBe(200);
    expect((await Product.findById(product._id)).variants[0].stock).toBe(4);

    // A late payment.failed event must NOT overwrite an already-Paid order
    const lateFailRaw = JSON.stringify({
      event: "payment.failed",
      payload: { payment: { entity: { order_id: mockRzpId } } },
    });
    const lateFailWh = await request(app)
      .post("/api/orders/webhook")
      .set("Content-Type", "application/json")
      .set("x-razorpay-signature", signRazorpayWebhook(lateFailRaw))
      .send(lateFailRaw);
    expect(lateFailWh.status).toBe(200);

    reloaded = await Order.findById(orderId);
    expect(reloaded.paymentStatus).toBe("Paid");

    // On a genuinely Pending order, payment.failed marks it Failed
    const pendingOrder = await Order.create({
      user: reloaded.user,
      items: reloaded.items,
      shippingAddress: VALID_SHIPPING_ADDRESS,
      totalAmount: 400,
      paymentMethod: "razorpay",
      paymentInfo: { razorpayOrderId: "order_wh_pending_fail" },
    });
    const pendingFailRaw = JSON.stringify({
      event: "payment.failed",
      payload: { payment: { entity: { order_id: "order_wh_pending_fail" } } },
    });
    await request(app)
      .post("/api/orders/webhook")
      .set("Content-Type", "application/json")
      .set("x-razorpay-signature", signRazorpayWebhook(pendingFailRaw))
      .send(pendingFailRaw);
    expect((await Order.findById(pendingOrder._id)).paymentStatus).toBe("Failed");
  });

  it("enforces order ownership, status transitions, COD auto-paid on delivery, and cancellation restocking", async () => {
    const customerA = await createUser({ email: "a@kadak.test" });
    const customerB = await createUser({ email: "b@kadak.test" });
    const admin = await createUser({ email: "admin@kadak.test", role: "admin" });

    const product = await createProduct({
      variants: [{ label: "250g", price: 350, stock: 10 }],
    });

    // Customer A places a COD order (qty 2 -> stock becomes 8)
    await addItemToCart(customerA.authHeader, product, 0, 2);
    const codRes = await request(app)
      .post("/api/orders")
      .set("Authorization", customerA.authHeader)
      .send({ shippingAddress: VALID_SHIPPING_ADDRESS, paymentMethod: "cod" });
    const codOrderId = codRes.body.order._id;

    // Customer B cannot read Customer A's order; Admin can
    const forbiddenRes = await request(app)
      .get(`/api/orders/${codOrderId}`)
      .set("Authorization", customerB.authHeader);
    expect(forbiddenRes.status).toBe(403);

    const adminReadRes = await request(app)
      .get(`/api/orders/${codOrderId}`)
      .set("Authorization", admin.authHeader);
    expect(adminReadRes.status).toBe(200);

    // COD order transitions Processing -> Shipped -> Delivered (auto-marks Paid + paidAt)
    const shipRes = await request(app)
      .patch(`/api/orders/${codOrderId}/status`)
      .set("Authorization", admin.authHeader)
      .send({ status: "Shipped" });
    expect(shipRes.status).toBe(200);
    expect(shipRes.body.status).toBe("Shipped");
    expect(shipRes.body.paymentStatus).toBe("Pending");

    const deliverRes = await request(app)
      .patch(`/api/orders/${codOrderId}/status`)
      .set("Authorization", admin.authHeader)
      .send({ status: "Delivered" });
    expect(deliverRes.status).toBe(200);
    expect(deliverRes.body.status).toBe("Delivered");
    expect(deliverRes.body.paymentStatus).toBe("Paid");
    expect(deliverRes.body.paidAt).toBeTruthy();

    // Terminal state Delivered cannot move backwards
    const rewindRes = await request(app)
      .patch(`/api/orders/${codOrderId}/status`)
      .set("Authorization", admin.authHeader)
      .send({ status: "Pending" });
    expect(rewindRes.status).toBe(400);

    // Unpaid online order cannot be shipped
    await addItemToCart(customerB.authHeader, product, 0, 1);
    vi.spyOn(razorpay.orders, "create").mockResolvedValue({
      id: "order_unpaid_guard",
      amount: 35000,
      currency: "INR",
    });
    const onlineRes = await request(app)
      .post("/api/orders")
      .set("Authorization", customerB.authHeader)
      .send({ shippingAddress: VALID_SHIPPING_ADDRESS });
    const unpaidOrderId = onlineRes.body.order._id;

    // Move Pending -> Processing first, then verify Shipping an unpaid online order is blocked
    await request(app)
      .patch(`/api/orders/${unpaidOrderId}/status`)
      .set("Authorization", admin.authHeader)
      .send({ status: "Processing" });

    const blockShipRes = await request(app)
      .patch(`/api/orders/${unpaidOrderId}/status`)
      .set("Authorization", admin.authHeader)
      .send({ status: "Shipped" });
    expect(blockShipRes.status).toBe(400);
    expect(blockShipRes.body.message).toMatch(/unpaid online order/i);

    // Place a second COD order (qty 3 -> stock drops 8 -> 5), then Cancel -> stock returns to 8
    await addItemToCart(customerA.authHeader, product, 0, 3);
    const cancelTargetRes = await request(app)
      .post("/api/orders")
      .set("Authorization", customerA.authHeader)
      .send({ shippingAddress: VALID_SHIPPING_ADDRESS, paymentMethod: "cod" });
    const cancelTargetId = cancelTargetRes.body.order._id;

    expect((await Product.findById(product._id)).variants[0].stock).toBe(5);
    expect((await Product.findById(product._id)).soldCount).toBe(5);

    const cancelRes = await request(app)
      .patch(`/api/orders/${cancelTargetId}/status`)
      .set("Authorization", admin.authHeader)
      .send({ status: "Cancelled" });
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.status).toBe("Cancelled");

    const afterCancelProduct = await Product.findById(product._id);
    expect(afterCancelProduct.variants[0].stock).toBe(8);
    expect(afterCancelProduct.soldCount).toBe(2);

    // Cancelling again is a no-op and must not double-restock
    const repeatCancel = await request(app)
      .patch(`/api/orders/${cancelTargetId}/status`)
      .set("Authorization", admin.authHeader)
      .send({ status: "Cancelled" });
    expect(repeatCancel.status).toBe(200);
    expect((await Product.findById(product._id)).variants[0].stock).toBe(8);
  });
});
