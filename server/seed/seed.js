import "dotenv/config";
import mongoose from "mongoose";
import Product from "../src/models/product.model.js";
import products from "./products.js";

const seed = async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log("Connected");

  await Product.deleteMany({});        // start fresh every run
  console.log("Old products cleared");

  for (const item of products) {
    try {
      const saved = await Product.create(item);
      console.log(`✅ Saved: ${saved.name} | basePrice: ${saved.basePrice}`);
    } catch (err) {
      console.log(`❌ Failed: ${item.name} → ${err.message}`);
    }
  }

  await mongoose.disconnect();
};

seed();