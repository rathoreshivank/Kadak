import { apiRequest } from "./client.js";

export const getProductOptions = () =>
  apiRequest("/api/products/options", { auth: false });

export const getProducts = (params = {}) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      query.set(key, String(value));
    }
  });
  const suffix = query.toString() ? `?${query.toString()}` : "";
  return apiRequest(`/api/products${suffix}`, { auth: false });
};

export const getProductBySlug = (slug) =>
  apiRequest(`/api/products/${encodeURIComponent(slug)}`, { auth: false });

export const createProduct = (payload) =>
  apiRequest("/api/products", { method: "POST", body: payload });

export const updateProduct = (id, payload) =>
  apiRequest(`/api/products/${id}`, { method: "PUT", body: payload });

export const deleteProduct = (id) =>
  apiRequest(`/api/products/${id}`, { method: "DELETE" });
