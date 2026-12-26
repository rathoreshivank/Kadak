import request from "supertest";
import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import app from "../src/app.js";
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

describe("Products & Upload Signature API", () => {
  it("returns product filter constants on GET /api/products/options", async () => {
    const res = await request(app).get("/api/products/options");

    expect(res.status).toBe(200);
    expect(res.body.CATEGORIES).toEqual(["coffee", "tea"]);
    expect(res.body.ROAST_LEVELS).toContain("Medium Dark");
    expect(res.body.TEA_TYPES).toContain("Masala Chai");
  });

  it("filters, searches safely, sorts, paginates, and omits heavy fields on GET /api/products", async () => {
    await createProduct({
      name: "Malabar Reserve (Special)",
      slug: "malabar-reserve",
      category: "coffee",
      roastLevel: "Dark",
      variants: [{ label: "250g", price: 500, stock: 8 }],
      soldCount: 40,
    });
    await createProduct({
      name: "Coorg Light Estate",
      slug: "coorg-light",
      category: "coffee",
      roastLevel: "Light",
      variants: [{ label: "250g", price: 350, stock: 0 }],
      soldCount: 5,
    });
    await createProduct({
      name: "Kadak Masala Chai",
      slug: "kadak-masala-chai",
      category: "tea",
      teaType: "Masala Chai",
      flavourProfile: ["Spiced", "Bold"],
      variants: [{ label: "100g", price: 249, stock: 12 }],
      soldCount: 95,
    });

    // Category + inStock filter
    const inStockCoffee = await request(app).get(
      "/api/products?category=coffee&inStock=true"
    );
    expect(inStockCoffee.status).toBe(200);
    expect(inStockCoffee.body.total).toBe(1);
    expect(inStockCoffee.body.products[0].slug).toBe("malabar-reserve");
    // List view must strip heavy detail-only fields
    expect(inStockCoffee.body.products[0].variants).toBeUndefined();
    expect(inStockCoffee.body.products[0].description).toBeUndefined();
    expect(inStockCoffee.body.products[0].tastingNotes).toBeUndefined();

    // Price range + sort by popular
    const popularRes = await request(app).get(
      "/api/products?minPrice=200&maxPrice=400&sort=popular"
    );
    expect(popularRes.status).toBe(200);
    expect(popularRes.body.products.map((p) => p.slug)).toEqual([
      "kadak-masala-chai",
      "coorg-light",
    ]);

    // Regex special chars in search query should be escaped safely
    const searchRes = await request(app).get(
      "/api/products?search=(Special)"
    );
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.total).toBe(1);
    expect(searchRes.body.products[0].slug).toBe("malabar-reserve");

    // Pagination metadata
    const pageRes = await request(app).get(
      "/api/products?sort=price_asc&page=2&limit=2"
    );
    expect(pageRes.status).toBe(200);
    expect(pageRes.body.page).toBe(2);
    expect(pageRes.body.total).toBe(3);
    expect(pageRes.body.totalPages).toBe(2);
    expect(pageRes.body.products).toHaveLength(1);
    expect(pageRes.body.products[0].slug).toBe("malabar-reserve");
  });

  it("fetches full product details by slug and returns 404 when missing", async () => {
    await createProduct({
      name: "Darjeeling First Flush",
      slug: "darjeeling-first-flush",
      category: "tea",
      teaType: "Black",
    });

    const okRes = await request(app).get("/api/products/darjeeling-first-flush");
    expect(okRes.status).toBe(200);
    expect(okRes.body.name).toBe("Darjeeling First Flush");
    expect(okRes.body.variants.length).toBeGreaterThan(0);
    expect(okRes.body.tastingNotes.length).toBeGreaterThan(0);

    const missingRes = await request(app).get("/api/products/does-not-exist");
    expect(missingRes.status).toBe(404);
  });

  it("blocks non-admin users from product mutation and upload-signature endpoints", async () => {
    const { authHeader } = await createUser({ role: "user" });
    const existing = await createProduct();

    const createRes = await request(app)
      .post("/api/products")
      .set("Authorization", authHeader)
      .send({ name: "Unauthorized" });
    expect(createRes.status).toBe(403);

    const signRes = await request(app)
      .post("/api/products/upload-signature")
      .set("Authorization", authHeader);
    expect(signRes.status).toBe(403);

    const updateRes = await request(app)
      .put(`/api/products/${existing._id}`)
      .set("Authorization", authHeader)
      .send({ name: "Hacked" });
    expect(updateRes.status).toBe(403);

    const deleteRes = await request(app)
      .delete(`/api/products/${existing._id}`)
      .set("Authorization", authHeader);
    expect(deleteRes.status).toBe(403);
  });

  it("lets admins create, update (preserving variant _ids), and delete products", async () => {
    const { authHeader } = await createUser({ role: "admin" });

    // Reject coffee product with a tea-only flavour
    const invalidRes = await request(app)
      .post("/api/products")
      .set("Authorization", authHeader)
      .send({
        name: "Bad Coffee",
        category: "coffee",
        roastLevel: "Medium",
        flavourProfile: ["Spiced"],
        variants: [{ label: "250g", price: 400, stock: 5 }],
      });
    expect(invalidRes.status).toBe(400);

    // Create valid coffee product; basePrice should be computed from lowest variant
    const createRes = await request(app)
      .post("/api/products")
      .set("Authorization", authHeader)
      .send({
        name: "Chikmagalur Peaberry",
        description: "Sweet and balanced peaberry beans.",
        category: "coffee",
        roastLevel: "Medium",
        flavourProfile: ["Chocolatey", "Nutty"],
        variants: [
          { label: "500g", price: 890, stock: 4 },
          { label: "250g", price: 460, stock: 12 },
        ],
      });
    expect(createRes.status).toBe(201);
    expect(createRes.body.slug).toBe("chikmagalur-peaberry");
    expect(createRes.body.basePrice).toBe(460);

    const original250gId = createRes.body.variants.find(
      (v) => v.label === "250g"
    )._id;

    // Update product WITHOUT sending variant _id — server should preserve it by matching label
    const updateRes = await request(app)
      .put(`/api/products/${createRes.body._id}`)
      .set("Authorization", authHeader)
      .send({
        variants: [
          { label: "250g", price: 420, stock: 15 },
          { label: "1kg", price: 1500, stock: 3 },
        ],
      });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.basePrice).toBe(420);
    const updated250g = updateRes.body.variants.find((v) => v.label === "250g");
    expect(updated250g._id).toBe(original250gId);

    // Delete product
    const deleteRes = await request(app)
      .delete(`/api/products/${createRes.body._id}`)
      .set("Authorization", authHeader);
    expect(deleteRes.status).toBe(200);

    const checkDeleted = await request(app).get(
      "/api/products/chikmagalur-peaberry"
    );
    expect(checkDeleted.status).toBe(404);
  });

  it("returns a signed Cloudinary upload payload for admins and 503 if unconfigured", async () => {
    const { authHeader } = await createUser({ role: "admin" });

    const signRes = await request(app)
      .post("/api/products/upload-signature")
      .set("Authorization", authHeader);

    expect(signRes.status).toBe(200);
    expect(signRes.headers["cache-control"]).toBe("no-store");
    expect(signRes.body.uploadUrl).toBe(
      "https://api.cloudinary.com/v1_1/kadak-test-cloud/image/upload"
    );
    expect(signRes.body.fields.api_key).toBe("1234567890");
    expect(signRes.body.fields.signature).toBeTruthy();
    expect(signRes.body.fields.public_id).toMatch(/^kadak\/products\//);
    expect(signRes.body.fields.overwrite).toBe("false");

    const savedSecret = process.env.CLOUDINARY_API_SECRET;
    try {
      process.env.CLOUDINARY_API_SECRET = "";
      const unconfiguredRes = await request(app)
        .post("/api/products/upload-signature")
        .set("Authorization", authHeader);
      expect(unconfiguredRes.status).toBe(503);
    } finally {
      process.env.CLOUDINARY_API_SECRET = savedSecret;
    }
  });
});
