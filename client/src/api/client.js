const API_BASE_URL = (import.meta.env.VITE_API_URL || "").trim().replace(/\/+$/, "");

export const TOKEN_KEY = "kadak_token";

export async function apiRequest(path, { method = "GET", body, auth = true } = {}) {
  const headers = {};
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (auth) {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await response.text();
  let data;
  let isJson = false;
  try {
    data = text ? JSON.parse(text) : null;
    isJson = true;
  } catch {
    data = text;
  }

  if (!response.ok) {
    const error = new Error(
      (isJson && data?.message) || `Request failed (${response.status})`
    );
    error.status = response.status;
    error.data = data;
    throw error;
  }

  if (text && !isJson) {
    const error = new Error(
      "API returned an unexpected non-JSON response. Check VITE_API_URL."
    );
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}
