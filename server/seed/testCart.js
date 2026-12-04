import "dotenv/config";
import mongoose from "mongoose";
import User from "../src/models/user.model.js";
import Product from "../src/models/product.model.js";
import Cart from "../src/models/cart.model.js";

const test = async () => {
  await mongoose.connect(process.env.MONGODB_URI);

  // 1. Find the test user and the Attikan product
  const user = await User.findOne({ email: "test@kadak.com" });
  const product = await Product.findOne({ name: /attikan/i });

  if (!user || !product) {
    console.log("❌ Missing test user or Attikan product. Run their seeds first.");
    await mongoose.disconnect();
    return;
  }

  // Clean slate: remove any old cart for this user before testing
  await Cart.deleteMany({ user: user._id });

  // 2. Grab the 250g variant's _id using `label`
  const variant250g = product.variants.find((v) => v.label.includes("250"));

  if (!variant250g) {
    console.log("❌ Could not find a 250g variant on Attikan.");
    await mongoose.disconnect();
    return;
  }

  // 3. Create a cart with Attikan (250g, qty 2)
  const cart = await Cart.create({
    user: user._id,
    items: [
      {
        product: product._id,
        variantId: variant250g._id,
        quantity: 2,
      },
    ],
  });
  console.log("1. Cart created with ID:", cart._id);

  // 4. Read it back WITHOUT populate (product is just an ObjectId)
  const rawCart = await Cart.findById(cart._id);
  console.log("2. Without populate (just ID):", rawCart.items[0].product);

  // 5. Read it back WITH populate (product becomes the full Product object)
  const populatedCart = await Cart.findById(cart._id).populate("items.product");
  const firstItem = populatedCart.items[0];
  const matchedVariant = firstItem.product.variants.id(firstItem.variantId);

  console.log("3. With populate → Product name:", firstItem.product.name);
  console.log("   Variant:", matchedVariant.label);
  console.log("   Live variant price:", matchedVariant.price);
  console.log("   Quantity:", firstItem.quantity);

  // 6. Try creating a SECOND cart for the same user → should fail with 11000
  try {
    await Cart.create({
      user: user._id,
      items: [],
    });
    console.log("4. ❌ Duplicate cart was allowed (bad)");
  } catch (err) {
    console.log("4. ✅ Duplicate cart blocked with code:", err.code); // 11000
  }

  await mongoose.disconnect();
};

test();