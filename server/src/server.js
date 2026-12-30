import "dotenv/config";
import mongoose from "mongoose";
import app from "./app.js";
import connectDB from "./config/db.js";

const port = process.env.PORT || 5000;
const SHUTDOWN_TIMEOUT_MS = 10_000;

await connectDB();

const server = app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});

let isShuttingDown = false;

const shutdown = (signal) => {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(`${signal} received. Starting graceful shutdown...`);

  // Safety net: force exit if a hung socket prevents clean exit
  const forceExitTimer = setTimeout(() => {
    console.error("Graceful shutdown timed out. Forcing exit.");
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);
  forceExitTimer.unref();

  // Stop accepting new HTTP connections; wait for in-flight requests to finish
  server.close(async (closeError) => {
    if (closeError) {
      console.error("Error closing HTTP server:", closeError);
    }

    try {
      await mongoose.connection.close();
      console.log("MongoDB connection closed. Shutdown complete.");
      process.exit(closeError ? 1 : 0);
    } catch (dbError) {
      console.error("Error closing MongoDB connection:", dbError);
      process.exit(1);
    }
  });
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
