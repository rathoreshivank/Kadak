import { apiRequest } from "./client.js";

export const createOrder = (shippingAddress, paymentMethod = "razorpay") =>
  apiRequest("/api/orders", {
    method: "POST",
    body: { shippingAddress, paymentMethod },
  });

export const verifyPayment = (payload) =>
  apiRequest("/api/orders/verify", { method: "POST", body: payload });

export const getMyOrders = () => apiRequest("/api/orders/my");

export const getOrderById = (id) => apiRequest(`/api/orders/${id}`);

export const getAllOrders = (params = {}) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      query.set(key, String(value));
    }
  });
  const suffix = query.toString() ? `?${query.toString()}` : "";
  return apiRequest(`/api/orders${suffix}`);
};

export const updateOrderStatus = (id, status) =>
  apiRequest(`/api/orders/${id}/status`, { method: "PATCH", body: { status } });
