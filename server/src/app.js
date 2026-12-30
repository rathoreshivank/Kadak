import express from "express";
import cors from "cors";
import helmet from "helmet";
import mongoose from "mongoose";
import authRoutes from "./routes/authRoute.js";
import productRoutes from "./routes/productRoutes.js";
import cartRoutes from "./routes/cartRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import { handleRazorpayWebhook } from "./controllers/orderController.js";

const app = express();

// Read the real client IP behind reverse proxies (Render, Railway, Nginx)
app.set("trust proxy", 1);

const DEFAULT_ORIGINS = ["http://localhost:5173", "http://127.0.0.1:5173"];
const configuredOrigins = (process.env.CORS_ORIGIN || "")
  .split(",")
  .map((origin) => origin.trim().replace(/\/+$/, ""))
  .filter(Boolean);
const allowedOrigins = new Set(
  configuredOrigins.length > 0 ? configuredOrigins : DEFAULT_ORIGINS
);

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      // Allow requests with no Origin header (curl, Postman, server-to-server webhooks, health checks)
      if (!origin) return callback(null, true);
      const normalized = origin.trim().replace(/\/+$/, "");
      if (allowedOrigins.has(normalized)) return callback(null, true);
      const err = new Error("Origin not allowed by CORS");
      err.statusCode = 403;
      return callback(err);
    },
  })
);
// Razorpay webhook needs exact raw bytes for signature checks (must run before express.json)
app.post(
  "/api/orders/webhook",
  express.raw({ type: "application/json", limit: "1mb" }),
  handleRazorpayWebhook
);

app.use(express.json({ limit: "1mb" }));

app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes)
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);

app.get("/", (_request, response) => {
  response.json({ message: "Kadak API is running" });
});

const DB_STATES = {
  0: "disconnected",
  1: "connected",
  2: "connecting",
  3: "disconnecting",
};

app.get("/health", (_req, res) => {
  const readyState = mongoose.connection.readyState;
  const isHealthy = readyState === 1;
  res.set("Cache-Control", "no-store");
  res.status(isHealthy ? 200 : 503).json({
    status: isHealthy ? "ok" : "error",
    db: DB_STATES[readyState] || "unknown",
    uptime: Math.floor(process.uptime()),
  });
});

// 404 handler for unmatched routes
app.use((req, res) => {
  res
    .status(404)
    .json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

// Global error-handling middleware (4 params tells Express this is an error handler)
app.use((err, _req, res, _next) => {
  console.error("Unhandled error:", err);

  // Malformed JSON sent in request body
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Invalid JSON in request body" });
  }

  // Request body exceeds express.json size limit
  if (err.type === "entity.too.large") {
    return res.status(413).json({ message: "Request body is too large" });
  }

  const statusCode = err.statusCode || err.status || 500;
  res.status(statusCode).json({
    message: statusCode === 500 ? "Internal server error" : err.message,
  });
});

export default app;
