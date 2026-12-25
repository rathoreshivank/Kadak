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

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export const getProductUploadSignature = () =>
  apiRequest("/api/products/upload-signature", { method: "POST" });

export async function uploadProductImage(file, { signal } = {}) {
  if (!file || !ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error("Choose a JPG, PNG, WebP, or AVIF image.");
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error("Each image must be 5 MB or smaller.");
  }

  const { uploadUrl, fields } = await getProductUploadSignature();
  const formData = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    formData.append(key, String(value));
  }
  formData.append("file", file);

  // Direct upload to Cloudinary — do not use apiRequest so no auth header is sent.
  const response = await fetch(uploadUrl, {
    method: "POST",
    body: formData,
    signal,
  });

  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.secure_url) {
    throw new Error(data?.error?.message || "Image upload failed.");
  }
  return data.secure_url;
}
