import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import mongoose from "mongoose";
import Product from "../src/models/product.model.js";
import products from "./products.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../.env") });

const seed = async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log("Connected to MongoDB");

  await Product.deleteMany({});
  console.log("Old products cleared");

  let savedCount = 0;
  let failedCount = 0;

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

  await mongoose.disconnect();
  if (failedCount > 0) process.exit(1);
};

seed().catch((err) => {
  console.error("Seed error:", err);
  process.exit(1);
});
