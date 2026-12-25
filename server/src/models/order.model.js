import mongoose from "mongoose";
import { ORDER_STATUSES, PAYMENT_STATUSES, PAYMENT_METHODS } from "../constants/orderOptions.js";

const orderItemSchema = new mongoose.Schema(
  {
    product: { 
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
      // kept so payment verification lowers the right variant's stock even if its label changes
    variantId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    name: {
      type: String,
      required: true,
    },
    image: String,
    variantLabel: {
      type: String,
      required: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    stockDeducted: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false },
);

const addressSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    line1: {
      type: String,
      required: true,
      trim: true,
    },
    city: {
      type: String,
      required: true,
      trim: true,
    },
    state: {
      type: String,
      required: true,
      trim: true,
    },
    pincode: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { _id: false },
);

const orderSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    items: {
      type: [orderItemSchema],
      validate: {
        validator: (items) => Array.isArray(items) && items.length > 0,
        message: "Order must contain at least one item.",
      },
    },
    shippingAddress: {
      type: addressSchema,
      required: true,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: ORDER_STATUSES,
      default: "Pending",
    },
    paymentMethod: {
      type: String,
      enum: PAYMENT_METHODS,
      default: "razorpay",
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: "Pending"
    },
    paymentInfo: {
      razorpayOrderId: String,
      razorpayPaymentId: String,
      razorpaySignature: {
        type: String,
        select: false,
      },
    },
    paidAt: Date,
  },
  { timestamps: true },
);

// Targeted indexes matching customer history, admin filtering, and Razorpay lookups
orderSchema.index({ user: 1, createdAt: -1, _id: -1 });
orderSchema.index({ status: 1, createdAt: -1, _id: -1 });
orderSchema.index({ "paymentInfo.razorpayOrderId": 1 }, { sparse: true });

const Order = mongoose.model("Order", orderSchema);

export default Order;
