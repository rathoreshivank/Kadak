import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import User from "../src/models/user.model.js";
import Product from "../src/models/product.model.js";
import Cart from "../src/models/cart.model.js";
import Order from "../src/models/order.model.js";
import generateToken from "../src/utils/generateToken.js";

let mongoServer;
let userCounter = 0;
let productCounter = 0;

export const VALID_SHIPPING_ADDRESS = {
  fullName: "Aarav Sharma",
  phone: "9876543210",
  line1: "42 Indiranagar 100ft Road",
  city: "Bengaluru",
  state: "Karnataka",
  pincode: "560038",
};

export async function connectTestDB() {
  const externalUri = process.env.TEST_MONGO_URI?.trim();
  if (externalUri) {
    // Safety guard: refuse to run against any database whose name does not include "test"
    const parsed = new URL(externalUri);
    const dbName = parsed.pathname.replace(/^\//, "");
    if (!dbName || !/test/i.test(dbName)) {
      throw new Error(
        `Refusing to run tests against database "${dbName || "(default)"}". TEST_MONGO_URI must target a database name containing "test" (e.g. kadak_test).`
      );
    }
    await mongoose.connect(externalUri);
  } else {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
  }

  // Ensure unique indexes exist before any test expects duplicate-key errors
  await Promise.all([
    User.init(),
    Product.init(),
    Cart.init(),
    Order.init(),
  ]);
}

export async function clearTestDB() {
  const collections = Object.values(mongoose.connection.collections);
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
}

export async function closeTestDB() {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
    mongoServer = undefined;
  }
}

export async function createUser(overrides = {}) {
  userCounter += 1;
  const user = await User.create({
    name: overrides.name || `Test User ${userCounter}`,
    email: overrides.email || `user${userCounter}@kadak.test`,
    password: overrides.password || "Password123!",
    role: overrides.role || "user",
  });
  const token = generateToken(user._id);
  return {
    user,
    token,
    authHeader: `Bearer ${token}`,
  };
}

export async function createProduct(overrides = {}) {
  productCounter += 1;
  const category = overrides.category || "coffee";
  const isTea = category === "tea";

  const baseData = {
    name: overrides.name || (isTea ? `Assam Tea ${productCounter}` : `Coorg Coffee ${productCounter}`),
    slug: overrides.slug || `${category}-product-${productCounter}`,
    description: overrides.description || "Small-lot Indian harvest roasted fresh.",
    images: overrides.images || ["https://res.cloudinary.com/kadak-test-cloud/image/upload/sample.jpg"],
    category,
    ...(isTea
      ? { teaType: overrides.teaType || "Black" }
      : { roastLevel: overrides.roastLevel || "Medium" }),
    drinkingPreference: overrides.drinkingPreference || ["With Milk", "Without Milk"],
    flavourProfile: overrides.flavourProfile || (isTea ? ["Malty", "Bold"] : ["Chocolatey", "Nutty"]),
    tastingNotes: overrides.tastingNotes || ["Dark Cocoa", "Jaggery"],
    quickFacts: overrides.quickFacts || {
      origin: isTea ? "Assam" : "Chikmagalur, Karnataka",
      brewTemp: "92°C",
      steepTime: "4 min",
      caffeine: "Medium",
    },
    variants: overrides.variants || [
      { label: "250g", price: 450, stock: 10 },
      { label: "500g", price: 820, stock: 5 },
    ],
    soldCount: overrides.soldCount ?? 0,
  };

  return Product.create(baseData);
}
