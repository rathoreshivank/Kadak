import express from "express";
import {
  getProductBySlug,
  getProductOptions,
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct,
} from "../controllers/productController.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";
import { signProductUpload } from "../controllers/uploadController.js";

const router = express.Router();

router.get("/options", getProductOptions);
router.get("/", getProducts);
router.get("/:slug", getProductBySlug);
router.post("/upload-signature", protect, adminOnly, signProductUpload);
router.post("/", protect, adminOnly, createProduct);
router.put("/:id", protect, adminOnly, updateProduct);
router.delete("/:id", protect, adminOnly, deleteProduct);

export default router;
