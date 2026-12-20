import express from "express";
import { protect, adminOnly } from "../middleware/authMiddleware.js";
import {
  createOrder,
  verifyPayment,
  getMyOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
} from "../controllers/orderController.js";

const router = express.Router();

// every order route needs a logged-in user
router.use(protect);

// /my and /verify must stay above /:id so express doesn't treat them as order IDs
router.post("/", createOrder);
router.post("/verify", verifyPayment);
router.get("/my", getMyOrders);

// admin routes
router.get("/", adminOnly, getAllOrders);
router.patch("/:id/status", adminOnly, updateOrderStatus);

// owner or admin (checked inside getOrderById)
router.get("/:id", getOrderById);

export default router;
