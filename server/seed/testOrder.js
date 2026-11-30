import "dotenv/config";
import mongoose from "mongoose";
import User from "../src/models/User.js";
import Product from "../src/models/Product.js";
import Cart from "../src/models/Cart.js";
import Order from "../src/models/Order.js";

const test = async () => {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("Connected to MongoDB");

    // user and cart 
    const user = await User.findOne({email: "test@kadak.com"})
    const cart = await Cart.findOne({user: user?._id}).populate("items.product");

    if (!user || !cart) {
        console.log(" Missing test user or cart. Run their seeds first.");
        await mongoose.disconnect();
        return;
    }

    // Stop early with a clear message if the cart has no items (avoids Mongoose empty-items validation error)
    if (cart.items.length === 0) {
        console.log("Cart is empty. Add items before creating an order.");
        await mongoose.disconnect();
        return;
    }

    // snapshot of each purchased item and total

    const orderItems = [];
    let totalAmount = 0;

    for (const item of cart.items) {
        // Guard against a deleted product: populate sets item.product to null if it no longer exists
        if (!item.product) continue;
        const variant = item.product.variants.id(item.variantId);
        if (!variant) continue; // skip if variant not found

        orderItems.push({
            product: item.product._id,
            name: item.product.name,
            image: item.product.images?.[0],
            variantLabel: variant.label,
            price: variant.price,
            quantity: item.quantity,
        });

        totalAmount += variant.price * item.quantity;
    };

    // create order

    const order = await Order.create({
        user: user._id,
        items: orderItems,
        shippingAddress: {
            fullName: "Test User",
            phone: "9876543210",
            line1: "12 MG Road",
            city: "Bengaluru",
            state: "Karnataka",
            pincode: "560001",
        },
        totalAmount,
    });

    console.log("Order created with ID:", order._id, "Total Amount:", totalAmount);

    await mongoose.disconnect();
}

test()