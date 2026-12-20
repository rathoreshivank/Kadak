import Product from "../models/product.model.js";
import * as productOptions from "../constants/productOptions.js";

const parseList = (value) => {
  if (!value) return null;
  const list = String(value)
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean); // remove empty/falsy values
  return list.length > 0 ? list : null;
};

const slugify = (value) => {
  if (typeof value !== "string") return undefined;
  return value
    .toLowerCase()
    .trim()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
};

// Keep existing variant _id values when a client omits them (e.g. matches by label)
// so cart.items[].variantId references don't break on product edits.
const preserveVariantIds = (existingVariants, incomingVariants) => {
  if (!Array.isArray(incomingVariants)) return incomingVariants;

  // builds a Set of IDs that the incoming variants already have
  const claimedIds = new Set(
    incomingVariants
      .filter((variant) => variant && variant._id)
      .map((variant) => String(variant._id)),
  );

  const existingByLabel = new Map();
  for (const variant of existingVariants) {
    const id = String(variant._id);
    if (claimedIds.has(id)) continue;
    const key = variant.label.toLowerCase().trim();
    if (!existingByLabel.has(key)) {
      existingByLabel.set(key, variant._id);
    }
  }

  return incomingVariants.map((variant) => {
    if (!variant || typeof variant !== "object" || variant._id) {
      return variant;
    }
    if (typeof variant.label !== "string") {
      return variant;
    }
    const key = variant.label.toLowerCase().trim();
    const matchedId = existingByLabel.get(key);
    if (!matchedId) {
      return variant;
    }
    existingByLabel.delete(key);
    return { ...variant, _id: matchedId };
  });
};

const SORT_OPTIONS = {
  price_asc: { basePrice: 1, _id: 1 },
  price_desc: { basePrice: -1, _id: -1 },
  popular: { soldCount: -1, _id: -1 },
  newest: { createdAt: -1, _id: -1 },
};

// GET /api/products
export const getProducts = async (req, res) => {
  try {
    const {
      category,
      roastLevel,
      teaType,
      drinkingPreference,
      flavourProfile,
      minPrice,
      maxPrice,
      search,
      sort,
      inStock,
    } = req.query;

    const filter = {}; // monogoDb filter object to hold all the filter criteria

    // multi-value filters
    const listFilter = {
      category,
      roastLevel,
      teaType,
      drinkingPreference,
      flavourProfile,
    };

    // Object.entries(listFilter) -- > Turns the object into an array of `[key, value]` pairs: `[["category", "coffee,tea"], ["flavourProfile", "fruity"], ...]`
    for (const [field, rawValue] of Object.entries(listFilter)) {
      const values = parseList(rawValue);
      if (values) {
        filter[field] = { $in: values };
      }
    }

    const priceFilter = {}; // price range filter againt basePrice
    const min = Number(minPrice);
    const max = Number(maxPrice);

    if (minPrice !== undefined && minPrice !== "" && !Number.isNaN(min)) {
      priceFilter.$gte = min;
    }

    if (maxPrice !== undefined && maxPrice !== "" && !Number.isNaN(max)) {
      priceFilter.$lte = max;
    }

    // object.keys -- returns an array of the keys ["$gte", "$lte"] in the object. If the length is greater than 0, it means there are some price filters to apply.
    if (Object.keys(priceFilter).length > 0) {
      filter.basePrice = priceFilter;
    }

    // inStock filter
    if (inStock === "true") {
      filter["variants.stock"] = { $gt: 0 }; // only include products with stock greater than 0
    }

    // search filter against name and description
    if (search && search.trim()) {
      const safeSearch = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(safeSearch.trim(), "i");
      filter.$or = [
        { name: regex },
        { description: regex },
        { tastingNotes: regex },
      ];
    }

    // sort option
    const sortOption = SORT_OPTIONS[sort] || SORT_OPTIONS.newest;

    // pagination
    const page = Math.max(parseInt(req.query.page) || 1, 1); // ensure page is at least 1
    const rawLimit = parseInt(req.query.limit, 10) || 12;
    const limit = Math.min(Math.max(rawLimit, 1), 50);
    const skip = (page - 1) * limit;

    const [products, total] = await Promise.all([
      Product.find(filter)
        .select("-description -tastingNotes -variants")
        .sort(sortOption)
        .skip(skip)
        .limit(limit)
        .lean(),
      Product.countDocuments(filter), // count the total number of products matching the filter criteria
    ]);

    res.status(200).json({
      products,
      page,
      totalPages: Math.ceil(total / limit),
      total,
    });
  } catch (error) {
    console.error("Error fetching products:", error);
    res.status(500).json({ message: "Failed to fetch products" });
  }
};

// GET /api/products/options
export const getProductOptions = async (req, res) => {
  res.status(200).json(productOptions);
};

// GET /api/products/:slug
export const getProductBySlug = async (req, res) => {
  try {
    const product = await Product.findOne({
      slug: req.params.slug.toLowerCase(),
    });

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.status(200).json(product);
  } catch (error) {
    console.error("Error fetching product by slug:", error);
    res.status(500).json({ message: "Failed to fetch product" });
  }
};

// admin only routes

// POST /api/products (admin only)
export const createProduct = async (req, res) => {
  try {
    // 1. Pull only allowed product fields (skip basePrice & soldCount)
    const {
      name,
      description,
      slug,
      category,
      roastLevel,
      teaType,
      drinkingPreference,
      flavourProfile,
      tastingNotes,
      quickFacts,
      variants,
      images,
    } = req.body || {};

    // 2. Create in MongoDB (triggers pre-save basePrice hook & schema checks)
    const product = await Product.create({
      name,
      slug: slugify(slug) || slugify(name) || undefined,
      description,
      images,
      category,
      roastLevel,
      teaType,
      drinkingPreference,
      flavourProfile,
      tastingNotes,
      quickFacts,
      variants,
    });

    res.status(201).json(product);
  } catch (error) {
    if (error.name === "ValidationError" || error.code === 11000) {
      return res.status(400).json({ message: error.message });
    }
    console.error("Error creating product:", error);
    res.status(500).json({ message: "Failed to create product" });
  }
};

// DELETE /api/products/:id (admin only)

export const deleteProduct = async (req, res) => {
  try {
    // 1. Find the product by ID and delete it
    const product = await Product.findByIdAndDelete(req.params.id);

    // 2. If the product was not found, return a 404 error
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    // 3. Return a success message
    res.status(200).json({ message: "Product deleted successfully" });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({ message: "Invalid product ID" });
    }
    console.error("Error deleting product:", error);
    res.status(500).json({ message: "Failed to delete product" });
  }
};

const ALLOWED_UPDATE_FIELDS = [
  "name",
  "description",
  "slug",
  "category",
  "roastLevel",
  "teaType",
  "drinkingPreference",
  "flavourProfile",
  "tastingNotes",
  "quickFacts",
  "variants",
  "images",
];

// PUT /api/products/:id (admin only)
export const updateProduct = async (req, res) => {
  try {
    // 1. Find existing product by ID
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    // 2. Copy only allowed fields that were actually sent in req.body
    const updates = req.body || {};
    for (const field of ALLOWED_UPDATE_FIELDS) {
      if (updates[field] !== undefined) {
        if (field === "variants") {
          product.variants = preserveVariantIds(
            product.variants,
            updates.variants,
          );
        } else if (field === "slug" && typeof updates.slug === "string") {
          const cleanedSlug = slugify(updates.slug);
          if (!cleanedSlug) {
            return res.status(400).json({ message: "Invalid slug" });
          }
          product.slug = cleanedSlug;
        } else {
          product[field] = updates[field];
        }
      }
    }

    // 3. Save (runs pre-save basePrice hook & category/flavour validators)
    const updatedProduct = await product.save();
    res.status(200).json(updatedProduct);
  } catch (error) {
    if (
      error.name === "ValidationError" ||
      error.name === "CastError" ||
      error.code === 11000
    ) {
      return res.status(400).json({ message: error.message });
    }
    console.error("Error updating product:", error);
    res.status(500).json({ message: "Failed to update product" });
  }
};

