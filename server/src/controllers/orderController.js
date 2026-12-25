import crypto from "crypto";
import razorpay from "../config/razorpay.js";
import Order from "../models/order.model.js";
import Cart from "../models/cart.model.js";
import Product from "../models/product.model.js";
import { ORDER_STATUSES, PAYMENT_METHODS } from "../constants/orderOptions.js";

// Lower variant stock, bump soldCount, and clear the user's cart after an order is confirmed.
const finalizeInventoryAndCart = async (order, userId) => {
  for (const item of order.items) {
    const product = await Product.findById(item.product);
    if (!product) continue;

    const variant = product.variants.id(item.variantId);
    if (!variant) continue;

    if (variant.stock < item.quantity) {
      console.warn(
        `Not enough stock for order ${order._id}: ${product.name} (${variant.label})`
      );
      continue;
    }

    variant.stock -= item.quantity;
    product.soldCount += item.quantity;
    await product.save();
  }

  const cart = await Cart.findOne({ user: userId });
  if (cart) {
    cart.items = [];
    await cart.save();
  }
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

    // Cash on Delivery skips Razorpay: confirm order immediately, deduct stock, clear cart
    if (paymentMethod === "cod") {
      const order = await Order.create({
        user: req.user._id,
        items: orderItems,
        shippingAddress,
        totalAmount,
        paymentMethod: "cod",
        status: "Processing",
        paymentStatus: "Pending",
      });

      await finalizeInventoryAndCart(order, req.user._id);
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

    // only flip to Paid if it isn't already Paid (stops double clicks from lowering stock twice)
    const paidOrder = await Order.findOneAndUpdate(
      { _id: order._id, paymentStatus: { $ne: "Paid" } },
      {
        $set: {
          paymentStatus: "Paid",
          status: "Processing",
          paidAt: new Date(),
          "paymentInfo.razorpayPaymentId": razorpay_payment_id,
          "paymentInfo.razorpaySignature": razorpay_signature,
        },
      },
      { returnDocument: "after" }
    ).select("-paymentInfo.razorpaySignature");

    if (!paidOrder) {
      const latestOrder = await Order.findById(order._id).select(
        "-paymentInfo.razorpaySignature"
      );
      return res
        .status(200)
        .json({ message: "Payment already verified", order: latestOrder });
    }

    await finalizeInventoryAndCart(paidOrder, req.user._id);

    res.status(200).json({ message: "Payment verified", order: paidOrder });
  } catch (error) {
    console.error("Error verifying payment:", error);
    res.status(500).json({ message: "Failed to verify payment" });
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

    order.status = status;
    // Mark Cash on Delivery orders as Paid once the courier marks them Delivered
    if (isCod && status === "Delivered" && order.paymentStatus !== "Paid") {
      order.paymentStatus = "Paid";
      order.paidAt = new Date();
    }
    await order.save();

    res.status(200).json(order);
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({ message: "Invalid order ID" });
    }
    console.error("Error updating order status:", error);
    res.status(500).json({ message: "Failed to update order status" });
  }
};
