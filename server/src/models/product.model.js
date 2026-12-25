import mongoose from "mongoose";

import {
  CATEGORIES,
  ROAST_LEVELS,
  TEA_TYPES,
  DRINKING_PREFERENCES,
  FLAVOURS_BY_CATEGORY,
  ALL_FLAVOURS,
  CAFFEINE_LEVELS,
} from "../constants/productOptions.js";

const variantSchema = new mongoose.Schema({
  label: {
    type: String,
    required: true,
    trim: true,
  },
  price: {
    type: Number,
    required: true,
    min: 0,
  },
  stock: {
    type: Number,
    required: true,
    min: 0,
    default: 0,
  },
});

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
    },
    images: {
      type: [String],
    },

    // ---------- Category + category-only fields ----------
    category: {
      type: String,
      enum: CATEGORIES,
      required: true,
    },

    roastLevel: {
      type: String,
      enum: ROAST_LEVELS,
      required: function () {
        return this.category === "coffee";
      },
    },

    teaType: {
      type: String,
      enum: TEA_TYPES,
      required: function () {
        return this.category === "tea";
      },
    },

    // ---------- Shared filter fields ----------
    drinkingPreference: [{
      type: String,
      enum: DRINKING_PREFERENCES,
    }],

    flavourProfile: {
      type: [{ type: String, enum: ALL_FLAVOURS }],
      validate: {
        validator: function (flavours) {
          const allowedFlavours = FLAVOURS_BY_CATEGORY[this.category] || [];
          return flavours.every((flavour) => allowedFlavours.includes(flavour));
        },
        message: (props) =>
          `Flavour(s) ${props.value} not allowed for this category`,
      },
    },

    // ---------- Display Only ----------
    tastingNotes: [
      {
        type: String,
        trim: true,
      },
    ],

    quickFacts: {
      origin: String,
      altitude: String,
      brewTemp: String,
      steepTime: String,
      caffeine: {
        type: String,
        enum: CAFFEINE_LEVELS,
      }
    },

    // ---------- Variants + Pricing ----------
    variants: {
      type: [variantSchema],
      validate: {
        validator: (v) => v.length > 0,
        message: "A product must have at least one variant"
      }
    },

    // Cached lowest price across all variants (e.g. "From ₹299" on product cards)
    // Stored at top level so sorting and price-range filtering in MongoDB stay fast and simple
    basePrice: {
      type: Number,
      min: 0
    },

    // ---------- Stats ----------
    soldCount: {
      type: Number,
      default: 0,
      min: 0
    }
  },
  { timestamps: true },
);

productSchema.pre("save", function () {
  if (this.variants.length > 0) {
    this.basePrice = Math.min(...this.variants.map((v) => v.price));
  }
});

// Targeted indexes matching real storefront & admin queries
productSchema.index({ category: 1, basePrice: 1, _id: 1 });
productSchema.index({ soldCount: -1, _id: -1 });
productSchema.index({ createdAt: -1, _id: -1 });

const Product = mongoose.model("Product", productSchema);

export default Product;
