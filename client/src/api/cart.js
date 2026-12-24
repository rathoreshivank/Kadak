import { apiRequest } from "./client.js";

export const getCart = () => apiRequest("/api/cart");

export const addCartItem = (payload) =>
  apiRequest("/api/cart/items", { method: "POST", body: payload });

export const updateCartItem = (itemId, quantity) =>
  apiRequest(`/api/cart/items/${itemId}`, { method: "PATCH", body: { quantity } });

export const removeCartItem = (itemId) =>
  apiRequest(`/api/cart/items/${itemId}`, { method: "DELETE" });

export const clearCart = () => apiRequest("/api/cart", { method: "DELETE" });
