import mongoose from "mongoose";

const MAX_RETRIES = 5;
const RETRY_DELAY_MS = 3_000;

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let listenersRegistered = false;

const registerConnectionListeners = () => {
  if (listenersRegistered) return;
  listenersRegistered = true;

  mongoose.connection.on("disconnected", () => {
    console.warn("MongoDB disconnected");
  });

  mongoose.connection.on("reconnected", () => {
    console.log("MongoDB reconnected");
  });

  mongoose.connection.on("error", (err) => {
    console.error("MongoDB connection error:", err.message);
  });
};

const connectDB = async () => {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    console.error("Missing MONGODB_URI in environment variables");
    process.exit(1);
  }

  registerConnectionListeners();

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt += 1) {
    try {
      const connection = await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 5_000,
        maxPoolSize: 10,
      });
      console.log(`MongoDB connected: ${connection.connection.host}`);
      return;
    } catch (error) {
      console.error(
        `MongoDB connection attempt ${attempt}/${MAX_RETRIES} failed: ${error.message}`
      );
      if (attempt === MAX_RETRIES) {
        console.error(
          "Could not connect to MongoDB after maximum retries. Exiting."
        );
        process.exit(1);
      }
      await delay(RETRY_DELAY_MS);
    }
  }
};

export default connectDB;
