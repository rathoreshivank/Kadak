import { apiRequest } from "./client.js";

export const register = (payload) =>
  apiRequest("/api/auth/register", { method: "POST", body: payload, auth: false });

export const login = (payload) =>
  apiRequest("/api/auth/login", { method: "POST", body: payload, auth: false });

export const getMe = () => apiRequest("/api/auth/me");
