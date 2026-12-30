import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import mongoose from "mongoose";
import Product from "../src/models/product.model.js";
import products from "./products.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../.env") });

const seed = async () => {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    console.error("Missing MONGODB_URI in environment variables");
    process.exit(1);
  }

  // Safety guard: never wipe a live production catalog by accident
  if (
    process.env.NODE_ENV === "production" &&
    process.env.ALLOW_DESTRUCTIVE_SEED !== "true"
  ) {
    console.error(
      "Refusing to run destructive seed in production (NODE_ENV=production). " +
        "Set ALLOW_DESTRUCTIVE_SEED=true if you intentionally want to wipe and re-seed products."
    );
    process.exit(1);
  }

  const connection = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5_000,
  });
  console.log(
    `Connected to MongoDB (${connection.connection.host}/${connection.connection.name})`
  );

  let savedCount = 0;
  let failedCount = 0;

  try {
    await Product.deleteMany({});
    console.log("Old products cleared");

    for (const item of products) {
      try {
        await Product.create(item);
        savedCount += 1;
      } catch (err) {
        failedCount += 1;
        console.error(`Failed: ${item.name} -> ${err.message}`);
      }
    }

    const coffees = products.filter((p) => p.category === "coffee").length;
    const teas = products.filter((p) => p.category === "tea").length;
    console.log(
      `Seed complete: ${savedCount}/${products.length} saved (${coffees} coffee, ${teas} tea), ${failedCount} failed`
    );
  } finally {
    await mongoose.disconnect();
  }

  if (failedCount > 0) process.exit(1);
};

seed().catch((err) => {
  console.error("Seed error:", err);
  process.exit(1);
});
