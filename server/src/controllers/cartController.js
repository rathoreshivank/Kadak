import Product from "../models/product.model.js";
import Cart from "../models/cart.model.js";
import formatCart from "../utils/formatcart.js";

// GET /api/cart
export const getCart = async (req, res) => {
  try {
    const cart = await Cart.findOne({
      user: req.user._id,
    });
    const formatted = await formatCart(cart);

    res.status(200).json(formatted);
  } catch (error) {
    console.error("Error fetching cart:", error);
    res.status(500).json({ message: "Failed to fetch cart" });
  }
};

// POST /api/cart/items
export const addToCart = async (req, res) => {
  try {
    const { productId, variantId, quantity = 1 } = req.body || {};
    const qty = Number(quantity);

    if (!productId || !variantId) {
      return res
        .status(400)
        .json({ message: "productId and variantId are required" });
    }

    if (
      quantity === null ||
      quantity === "" ||
      typeof quantity === "boolean" ||
      !Number.isInteger(qty) ||
      qty < 1
    ) {
      return res
        .status(400)
        .json({ message: "Quantity must be a positive whole number" });
    }

    // 1. Check that the product and specific variant actually exist
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    const variant = product.variants.id(variantId);
    if (!variant) {
      return res.status(404).json({ message: "Variant not found" });
    }

    // 2. Find user's cart, or prepare a new one in memory
    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      cart = new Cart({ user: req.user._id, items: [] });
    }

    // 3. Check if this exact product + variant is already in the cart
    const existingItem = cart.items.find(
      (item) =>
        item.product.equals(productId) && item.variantId.equals(variantId),
    );

    // 4. Verify combined quantity doesn't exceed live stock
    const newQty = existingItem ? existingItem.quantity + qty : qty;
    if (newQty > variant.stock) {
      return res.status(400).json({
        message:
          variant.stock === 0
            ? "This variant is out of stock"
            : `Only ${variant.stock} left in stock`,
      });
    }

    // 5. Update quantity or add new item, then save & format
    if (existingItem) {
      existingItem.quantity = newQty;
    } else {
      cart.items.push({ product: productId, variantId, quantity: qty });
    }

    await cart.save();
    const formatted = await formatCart(cart);
    res.status(200).json(formatted);
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({ message: "Invalid product or variant ID" });
    }
    console.error("Error adding to cart:", error);
    res.status(500).json({ message: "Failed to add item to cart" });
  }
};


// PATCH /api/cart/items/:itemId

export const updateCartItem = async (req, res) => {
  try {
    const {itemId} = req.params;
    const {quantity} = req.body || {};
    const qty = Number(quantity);

    // 1. Ensure a whole number was sent (reject missing, empty string, decimals, or booleans)
    if (
      quantity === undefined ||
      quantity === null ||
      quantity === "" ||
      typeof quantity === "boolean" ||
      !Number.isInteger(qty)
    ) {
      return res
        .status(400)
        .json({ message: "Quantity must be a whole number" });
    }

    // user's cart
    const cart = await Cart.findOne({ user: req.user._id});
    if (!cart) {
      return res.status(404).json({ message: "Cart not found"})
    }

    // user's cart item
    const item = cart.items.id(itemId);
    if (!item) {
      return res.status(404).json({ message: "cart item not found"})
    }

    if (qty < 1) {
      item.deleteOne();
    } else {
      // verify live product/variant and stock before updating
      const product = await Product.findById(item.product);
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }

      const variant = product.variants.id(item.variantId);
      if (!variant) {
        return res.status(404).json({ message: "Variant not found" });
      }

      if (qty > variant.stock) {
        return res.status(400).json({
          message:
            variant.stock === 0
              ? "This variant is out of stock"
              : `Only ${variant.stock} left in stock`,
        });
      }

      item.quantity = qty;
    }

    await cart.save();
    const formatted = await formatCart(cart);
    res.status(200).json(formatted);
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({ message: "Invalid cart item ID" });
    }
    console.error("Error updating cart item:", error);
    res.status(500).json({ message: "Failed to update cart item" });
  }
};

// DELETE /api/cart/items/:itemId
export const removeCartItem = async (req, res) => {
  try {
    const { itemId } = req.params;

    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      return res.status(404).json({ message: "Cart not found" });
    }

    const item = cart.items.id(itemId);
    if (!item) {
      return res.status(404).json({ message: "Cart item not found" });
    }

    item.deleteOne();
    await cart.save();

    const formatted = await formatCart(cart);
    res.status(200).json(formatted);
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({ message: "Invalid cart item ID" });
    }
    console.error("Error removing cart item:", error);
    res.status(500).json({ message: "Failed to remove cart item" });
  }
};

// DELETE /api/cart
export const clearCart = async (req, res) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id });

    if (cart) {
      cart.items = [];
      await cart.save();
    }

    const formatted = await formatCart(cart);
    res.status(200).json(formatted);
  } catch (error) {
    console.error("Error clearing cart:", error);
    res.status(500).json({ message: "Failed to clear cart" });
  }
};