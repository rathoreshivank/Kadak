import request from "supertest";
import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import app from "../src/app.js";
import Product from "../src/models/product.model.js";
import Cart from "../src/models/cart.model.js";
import {
  connectTestDB,
  clearTestDB,
  closeTestDB,
  createUser,
  createProduct,
} from "./testDb.js";

beforeAll(async () => {
  await connectTestDB();
});

beforeEach(async () => {
  await clearTestDB();
});

afterAll(async () => {
  await closeTestDB();
});

describe("Cart API", () => {
  it("requires authentication and returns an empty cart for new users", async () => {
    const unauthRes = await request(app).get("/api/cart");
    expect(unauthRes.status).toBe(401);

    const { authHeader } = await createUser();
    const res = await request(app)
      .get("/api/cart")
      .set("Authorization", authHeader);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      items: [],
      itemCount: 0,
      subtotal: 0,
    });
  });

  it("adds items, merges duplicate variants, enforces stock limits, and validates quantities", async () => {
    const { authHeader } = await createUser();
    const product = await createProduct({
      variants: [{ label: "250g", price: 300, stock: 3 }],
    });
    const variantId = product.variants[0]._id;

    // Reject non-integer or non-positive quantities
    for (const badQty of [0, -2, 1.5, true, ""]) {
      const badRes = await request(app)
        .post("/api/cart/items")
        .set("Authorization", authHeader)
        .send({ productId: product._id, variantId, quantity: badQty });
      expect(badRes.status).toBe(400);
    }

    // Add 2 units
    const firstAdd = await request(app)
      .post("/api/cart/items")
      .set("Authorization", authHeader)
      .send({ productId: product._id, variantId, quantity: 2 });
    expect(firstAdd.status).toBe(200);
    expect(firstAdd.body.itemCount).toBe(2);
    expect(firstAdd.body.subtotal).toBe(600);

    // Adding 1 more of the same variant merges into 1 line item (qty 3)
    const secondAdd = await request(app)
      .post("/api/cart/items")
      .set("Authorization", authHeader)
      .send({ productId: product._id, variantId, quantity: 1 });
    expect(secondAdd.status).toBe(200);
    expect(secondAdd.body.items).toHaveLength(1);
    expect(secondAdd.body.itemCount).toBe(3);
    expect(secondAdd.body.subtotal).toBe(900);

    // Exceeding live stock (3 + 1 > 3) must fail with 400
    const overStockRes = await request(app)
      .post("/api/cart/items")
      .set("Authorization", authHeader)
      .send({ productId: product._id, variantId, quantity: 1 });
    expect(overStockRes.status).toBe(400);
    expect(overStockRes.body.message).toBe("Only 3 left in stock");
  });

  it("updates item quantity, removes item at quantity 0, and clears the cart", async () => {
    const { authHeader } = await createUser();
    const product = await createProduct({
      variants: [
        { label: "250g", price: 400, stock: 5 },
        { label: "500g", price: 750, stock: 5 },
      ],
    });

    const added = await request(app)
      .post("/api/cart/items")
      .set("Authorization", authHeader)
      .send({
        productId: product._id,
        variantId: product.variants[0]._id,
        quantity: 1,
      });
    const itemId = added.body.items[0]._id;

    // Update quantity to 3
    const updated = await request(app)
      .patch(`/api/cart/items/${itemId}`)
      .set("Authorization", authHeader)
      .send({ quantity: 3 });
    expect(updated.status).toBe(200);
    expect(updated.body.itemCount).toBe(3);
    expect(updated.body.subtotal).toBe(1200);

    // Updating past stock fails
    const tooMany = await request(app)
      .patch(`/api/cart/items/${itemId}`)
      .set("Authorization", authHeader)
      .send({ quantity: 9 });
    expect(tooMany.status).toBe(400);

    // Quantity 0 removes the item
    const removed = await request(app)
      .patch(`/api/cart/items/${itemId}`)
      .set("Authorization", authHeader)
      .send({ quantity: 0 });
    expect(removed.status).toBe(200);
    expect(removed.body.items).toHaveLength(0);

    // Add another item, then clear entire cart
    await request(app)
      .post("/api/cart/items")
      .set("Authorization", authHeader)
      .send({
        productId: product._id,
        variantId: product.variants[1]._id,
        quantity: 2,
      });

    const cleared = await request(app)
      .delete("/api/cart")
      .set("Authorization", authHeader);
    expect(cleared.status).toBe(200);
    expect(cleared.body).toEqual({ items: [], itemCount: 0, subtotal: 0 });
  });

  it("prunes deleted products and removed variants from MongoDB when formatting the cart", async () => {
    const { user, authHeader } = await createUser();
    const doomedProduct = await createProduct({
      name: "Will Be Deleted",
      variants: [{ label: "250g", price: 300, stock: 5 }],
    });
    const editedProduct = await createProduct({
      name: "Edited Variants Coffee",
      variants: [
        { label: "100g", price: 200, stock: 5 },
        { label: "250g", price: 450, stock: 5 },
      ],
    });

    // Put 3 items in cart: doomedProduct, editedProduct[0] (will be removed), editedProduct[1] (survives)
    await request(app)
      .post("/api/cart/items")
      .set("Authorization", authHeader)
      .send({
        productId: doomedProduct._id,
        variantId: doomedProduct.variants[0]._id,
        quantity: 1,
      });
    await request(app)
      .post("/api/cart/items")
      .set("Authorization", authHeader)
      .send({
        productId: editedProduct._id,
        variantId: editedProduct.variants[0]._id,
        quantity: 1,
      });
    await request(app)
      .post("/api/cart/items")
      .set("Authorization", authHeader)
      .send({
        productId: editedProduct._id,
        variantId: editedProduct.variants[1]._id,
        quantity: 2,
      });

    // Delete the first product and drop the 100g variant from the second
    await Product.findByIdAndDelete(doomedProduct._id);
    editedProduct.variants = [editedProduct.variants[1]];
    await editedProduct.save();

    // Reading cart should return only the 1 valid item AND persist the cleanup
    const cartRes = await request(app)
      .get("/api/cart")
      .set("Authorization", authHeader);
    expect(cartRes.status).toBe(200);
    expect(cartRes.body.items).toHaveLength(1);
    expect(cartRes.body.itemCount).toBe(2);
    expect(cartRes.body.subtotal).toBe(900);

    // Confirm ghost items are actually gone from MongoDB so checkout won't choke
    const savedCart = await Cart.findOne({ user: user._id });
    expect(savedCart.items).toHaveLength(1);
    expect(savedCart.items[0].variantId.equals(editedProduct.variants[0]._id)).toBe(
      true
    );
  });
});
