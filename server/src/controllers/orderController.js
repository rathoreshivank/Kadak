import crypto from "crypto";
import razorpay from "../config/razorpay.js";
import Order from "../models/order.model.js";
import Cart from "../models/cart.model.js";
import Product from "../models/product.model.js";
import {
  ORDER_STATUSES,
  PAYMENT_METHODS,
  ALLOWED_STATUS_TRANSITIONS,
} from "../constants/orderOptions.js";

// Atomically restore stock and safely decrement soldCount (never below 0).
const restockItems = async (items) => {
  for (const item of items) {
    await Product.updateOne(
      { _id: item.product, "variants._id": item.variantId },
      { $inc: { "variants.$.stock": item.quantity } }
    );
    await Product.updateOne(
      { _id: item.product, soldCount: { $gte: item.quantity } },
      { $inc: { soldCount: -item.quantity } }
    );
  }
};

// Atomically reserve stock for COD orders; rolls back earlier items if any fails.
const reserveInventoryAtomic = async (items) => {
  const reserved = [];
  for (const item of items) {
    const result = await Product.updateOne(
      {
        _id: item.product,
        variants: {
          $elemMatch: { _id: item.variantId, stock: { $gte: item.quantity } },
        },
      },
      {
        $inc: {
          "variants.$.stock": -item.quantity,
          soldCount: item.quantity,
        },
      }
    );

    if (result.modifiedCount !== 1) {
      if (reserved.length > 0) {
        await restockItems(reserved);
      }
      return { ok: false, failedItem: item };
    }
    reserved.push(item);
  }
  return { ok: true, reserved };
};

// Best-effort atomic stock deduction after online payment is already captured.
// Marks item.stockDeducted = true only when the DB update succeeded.
const deductInventoryBestEffort = async (items) => {
  for (const item of items) {
    const result = await Product.updateOne(
      {
        _id: item.product,
        variants: {
          $elemMatch: { _id: item.variantId, stock: { $gte: item.quantity } },
        },
      },
      {
        $inc: {
          "variants.$.stock": -item.quantity,
          soldCount: item.quantity,
        },
      }
    );

    if (result.modifiedCount === 1) {
      item.stockDeducted = true;
    } else {
      console.warn(
        `Not enough stock after payment capture: ${item.name} (${item.variantLabel})`
      );
    }
  }
};

const clearUserCart = async (userId) => {
  const cart = await Cart.findOne({ user: userId });
  if (cart) {
    cart.items = [];
    await cart.save();
  }
};

// Atomically flip an order to Paid once, deduct stock, save stockDeducted flags, and clear cart.
// Shared by browser verification (/verify) and Razorpay's webhook (/webhook).
const markOrderAsPaid = async ({
  orderId,
  razorpayPaymentId,
  razorpaySignature,
}) => {
  const updateFields = {
    paymentStatus: "Paid",
    status: "Processing",
    paidAt: new Date(),
  };
  if (razorpayPaymentId) {
    updateFields["paymentInfo.razorpayPaymentId"] = razorpayPaymentId;
  }
  if (razorpaySignature) {
    updateFields["paymentInfo.razorpaySignature"] = razorpaySignature;
  }

  // Only flip to Paid if it isn't already Paid (stops browser + webhook from lowering stock twice)
  const paidOrder = await Order.findOneAndUpdate(
    { _id: orderId, paymentStatus: { $ne: "Paid" } },
    { $set: updateFields },
    { returnDocument: "after" }
  ).select("-paymentInfo.razorpaySignature");

  if (!paidOrder) {
    const latestOrder = await Order.findById(orderId).select(
      "-paymentInfo.razorpaySignature"
    );
    return { alreadyPaid: true, order: latestOrder };
  }

  await deductInventoryBestEffort(paidOrder.items);
  await Order.updateOne(
    { _id: paidOrder._id },
    { $set: { items: paidOrder.items } }
  );
  await clearUserCart(paidOrder.user);

  return { alreadyPaid: false, order: paidOrder };
};

// POST /api/orders
export const createOrder = async (req, res) => {
  try {
    const { shippingAddress, paymentMethod = "razorpay" } = req.body || {};
    if (!shippingAddress) {
      return res.status(400).json({ message: "Shipping address is required" });
    }
    if (!PAYMENT_METHODS.includes(paymentMethod)) {
      return res.status(400).json({ message: "Invalid payment method" });
    }

    const cart = await Cart.findOne({ user: req.user._id }).populate(
      "items.product"
    );
    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ message: "Cart is empty" });
    }

    const orderItems = [];
    let totalAmount = 0;

    for (const item of cart.items) {
      const product = item.product;
      if (!product) {
        return res.status(400).json({
          message: "A product in your cart is no longer available",
        });
      }

      const variant = product.variants.id(item.variantId);
      if (!variant) {
        return res.status(400).json({
          message: `A variant for ${product.name} is no longer available`,
        });
      }

      if (item.quantity > variant.stock) {
        return res.status(400).json({
          message:
            variant.stock === 0
              ? `${product.name} (${variant.label}) is out of stock`
              : `Only ${variant.stock} left for ${product.name} (${variant.label})`,
        });
      }

      orderItems.push({
        product: product._id,
        variantId: variant._id,
        name: product.name,
        image: product.images?.[0] || null,
        variantLabel: variant.label,
        price: variant.price,
        quantity: item.quantity,
      });

      totalAmount += variant.price * item.quantity;
    }

    // razorpay wants paise (₹499 -> 49900) and requires at least ₹1
    const amountInPaise = Math.round(totalAmount * 100);
    if (amountInPaise < 100) {
      return res.status(400).json({ message: "Invalid order total" });
    }

    // Cash on Delivery skips Razorpay: validate first, reserve stock atomically, save order, clear cart
    if (paymentMethod === "cod") {
      const order = new Order({
        user: req.user._id,
        items: orderItems.map((item) => ({ ...item, stockDeducted: true })),
        shippingAddress,
        totalAmount,
        paymentMethod: "cod",
        status: "Processing",
        paymentStatus: "Pending",
      });

      // Validate address & schema before touching inventory
      await order.validate();

      const reservation = await reserveInventoryAtomic(orderItems);
      if (!reservation.ok) {
        return res.status(409).json({
          message: `${reservation.failedItem.name} (${reservation.failedItem.variantLabel}) just ran out of stock. Please review your cart.`,
        });
      }

      try {
        await order.save();
      } catch (saveError) {
        await restockItems(reservation.reserved);
        throw saveError;
      }

      await clearUserCart(req.user._id);
      return res.status(201).json({ order });
    }

    // create razorpay order first so we don't save a broken order if razorpay fails
    // strip UUID hyphens so "rcpt_" + 32 hex chars stays within Razorpay's 40-char receipt limit
    const rzpOrder = await razorpay.orders.create({
      amount: amountInPaise,
      currency: "INR",
      receipt: `rcpt_${crypto.randomUUID().replace(/-/g, "")}`,
    });

    const order = await Order.create({
      user: req.user._id,
      items: orderItems,
      shippingAddress,
      totalAmount,
      paymentMethod: "razorpay",
      paymentInfo: {
        razorpayOrderId: rzpOrder.id,
      },
    });

    res.status(201).json({
      order,
      razorpayOrder: {
        id: rzpOrder.id,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency,
      },
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }
    console.error("Error creating order:", error);
    res.status(500).json({ message: "Failed to create order" });
  }
};

// POST /api/orders/verify
export const verifyPayment = async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body || {};

    if (
      typeof razorpay_order_id !== "string" ||
      typeof razorpay_payment_id !== "string" ||
      typeof razorpay_signature !== "string"
    ) {
      return res
        .status(400)
        .json({ message: "Missing Razorpay payment details" });
    }

    const order = await Order.findOne({
      "paymentInfo.razorpayOrderId": razorpay_order_id,
      user: req.user._id,
    });
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    // rebuild the signature using our secret and compare with what razorpay sent
    const textToSign = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(textToSign)
      .digest("hex");

    const expectedBuffer = Buffer.from(expectedSignature, "utf8");
    const receivedBuffer = Buffer.from(razorpay_signature, "utf8");

    if (expectedBuffer.length !== receivedBuffer.length) {
      return res.status(400).json({ message: "Invalid payment signature" });
    }

    const isSignatureValid = crypto.timingSafeEqual(
      expectedBuffer,
      receivedBuffer
    );
    if (!isSignatureValid) {
      return res.status(400).json({ message: "Invalid payment signature" });
    }

    if (order.paymentStatus === "Paid") {
      return res.status(200).json({ message: "Payment already verified", order });
    }

    const result = await markOrderAsPaid({
      orderId: order._id,
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature,
    });

    res.status(200).json({
      message: result.alreadyPaid ? "Payment already verified" : "Payment verified",
      order: result.order,
    });
  } catch (error) {
    console.error("Error verifying payment:", error);
    res.status(500).json({ message: "Failed to verify payment" });
  }
};

// POST /api/orders/webhook (called directly by Razorpay servers, raw JSON body required)
export const handleRazorpayWebhook = async (req, res) => {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
    if (!webhookSecret) {
      return res
        .status(503)
        .json({ message: "Razorpay webhook is not configured" });
    }

    const signature = req.get("x-razorpay-signature");
    if (!signature || !Buffer.isBuffer(req.body)) {
      return res.status(400).json({ message: "Invalid webhook request" });
    }

    const expectedSignature = crypto
      .createHmac("sha256", webhookSecret)
      .update(req.body)
      .digest("hex");

    const expectedBuffer = Buffer.from(expectedSignature, "utf8");
    const receivedBuffer = Buffer.from(signature, "utf8");

    if (
      expectedBuffer.length !== receivedBuffer.length ||
      !crypto.timingSafeEqual(expectedBuffer, receivedBuffer)
    ) {
      return res.status(400).json({ message: "Invalid webhook signature" });
    }

    let event;
    try {
      event = JSON.parse(req.body.toString("utf8"));
    } catch {
      return res.status(400).json({ message: "Invalid JSON payload" });
    }

    const eventName = event?.event;

    if (eventName === "payment.captured" || eventName === "order.paid") {
      const paymentEntity = event?.payload?.payment?.entity;
      const razorpayOrderId =
        paymentEntity?.order_id || event?.payload?.order?.entity?.id;
      const razorpayPaymentId = paymentEntity?.id;

      if (!razorpayOrderId) {
        return res.status(200).json({ received: true });
      }

      const order = await Order.findOne({
        "paymentInfo.razorpayOrderId": razorpayOrderId,
      });
      if (!order) {
        return res.status(200).json({ received: true });
      }

      if (
        typeof paymentEntity?.amount === "number" &&
        paymentEntity.amount !== Math.round(order.totalAmount * 100)
      ) {
        console.warn(
          `Webhook amount mismatch for order ${order._id}: got ${paymentEntity.amount}, expected ${Math.round(order.totalAmount * 100)}`
        );
        return res.status(200).json({ received: true });
      }

      await markOrderAsPaid({
        orderId: order._id,
        razorpayPaymentId,
      });
      return res.status(200).json({ received: true });
    }

    if (eventName === "payment.failed") {
      const razorpayOrderId = event?.payload?.payment?.entity?.order_id;
      if (razorpayOrderId) {
        // Only mark Pending orders as Failed so a late failure never overwrites a Paid retry
        await Order.updateOne(
          {
            "paymentInfo.razorpayOrderId": razorpayOrderId,
            paymentStatus: "Pending",
          },
          { $set: { paymentStatus: "Failed" } }
        );
      }
      return res.status(200).json({ received: true });
    }

    return res.status(200).json({ received: true });
  } catch (error) {
    console.error("Error handling Razorpay webhook:", error);
    return res.status(500).json({ message: "Failed to process webhook" });
  }
};

// GET /api/orders/my
export const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({
      createdAt: -1,
      _id: -1,
    });
    res.status(200).json({ count: orders.length, orders });
  } catch (error) {
    console.error("Error fetching user orders:", error);
    res.status(500).json({ message: "Failed to fetch orders" });
  }
};

// GET /api/orders/:id (owner or admin)
export const getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    // stop customers from reading someone else's order
    if (!order.user.equals(req.user._id) && req.user.role !== "admin") {
      return res.status(403).json({ message: "Access denied" });
    }

    res.status(200).json(order);
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({ message: "Invalid order ID" });
    }
    console.error("Error fetching order:", error);
    res.status(500).json({ message: "Failed to fetch order" });
  }
};

// GET /api/orders (admin only)
export const getAllOrders = async (req, res) => {
  try {
    const filter = {};
    if (req.query.status && ORDER_STATUSES.includes(req.query.status)) {
      filter.status = req.query.status;
    }

    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 50);
    const skip = (page - 1) * limit;

    const orders = await Order.find(filter)
      .populate("user", "name email")
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Order.countDocuments(filter);

    res.status(200).json({
      orders,
      page,
      totalPages: Math.ceil(total / limit),
      total,
    });
  } catch (error) {
    console.error("Error fetching all orders:", error);
    res.status(500).json({ message: "Failed to fetch orders" });
  }
};

// PATCH /api/orders/:id/status (admin only)
export const updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body || {};
    if (!status || !ORDER_STATUSES.includes(status)) {
      return res.status(400).json({
        message: `Invalid status. Allowed: ${ORDER_STATUSES.join(", ")}`,
      });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    if (status === order.status) {
      return res.status(200).json(order);
    }

    const allowedNext = ALLOWED_STATUS_TRANSITIONS[order.status] || [];
    if (!allowedNext.includes(status)) {
      return res.status(400).json({
        message: `Cannot change order status from ${order.status} to ${status}`,
      });
    }

    const isCod = order.paymentMethod === "cod";
    if (
      (status === "Shipped" || status === "Delivered") &&
      !isCod &&
      order.paymentStatus !== "Paid"
    ) {
      return res.status(400).json({
        message: "Cannot ship or deliver an unpaid online order",
      });
    }

    const updateFields = { status };
    // Mark Cash on Delivery orders as Paid once the courier marks them Delivered
    if (isCod && status === "Delivered" && order.paymentStatus !== "Paid") {
      updateFields.paymentStatus = "Paid";
      updateFields.paidAt = new Date();
    }

    // Guard on the observed status so concurrent requests cannot double-restock on cancellation
    const updatedOrder = await Order.findOneAndUpdate(
      { _id: order._id, status: order.status },
      { $set: updateFields },
      { returnDocument: "after" }
    );
    if (!updatedOrder) {
      return res.status(409).json({
        message: "Order status changed concurrently. Please refresh.",
      });
    }

    if (status === "Cancelled") {
      const toRestock = updatedOrder.items.filter((item) => item.stockDeducted);
      if (toRestock.length > 0) {
        await restockItems(toRestock);
      }
    }

    res.status(200).json(updatedOrder);
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({ message: "Invalid order ID" });
    }
    console.error("Error updating order status:", error);
    res.status(500).json({ message: "Failed to update order status" });
  }
};
