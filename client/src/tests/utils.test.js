import { describe, it, expect, vi, afterEach } from "vitest";
import { formatCurrency } from "../utils/formatCurrency.js";
import { optimizeImage } from "../utils/optimizeImage.js";
import { apiRequest, TOKEN_KEY } from "../api/client.js";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("formatCurrency", () => {
  it("formats Indian Rupee amounts with Indian grouping and no decimals", () => {
    expect(formatCurrency(0)).toBe("₹0");
    expect(formatCurrency(499)).toBe("₹499");
    expect(formatCurrency(12500)).toBe("₹12,500");
    expect(formatCurrency(125000)).toBe("₹1,25,000");
  });
});

describe("optimizeImage", () => {
  it("injects Cloudinary delivery transforms with the requested width", () => {
    const raw =
      "https://res.cloudinary.com/demo/image/upload/v1700000/kadak/products/bag.jpg";
    expect(optimizeImage(raw, 540)).toBe(
      "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,c_limit,w_540/v1700000/kadak/products/bag.jpg",
    );
  });

  it("does not double-inject transforms and passes non-Cloudinary URLs unchanged", () => {
    const alreadyOptimized =
      "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,c_limit,w_600/v1/pic.jpg";
    expect(optimizeImage(alreadyOptimized, 360)).toBe(alreadyOptimized);

    const external = "https://example.com/coffee.webp";
    expect(optimizeImage(external, 600)).toBe(external);
    expect(optimizeImage("")).toBeNull();
    expect(optimizeImage(null)).toBeNull();
  });
});

describe("apiRequest", () => {
  it("attaches the stored Bearer token and JSON headers on authenticated requests", async () => {
    localStorage.setItem(TOKEN_KEY, "jwt-abc-123");
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ ok: true }),
    });

    const data = await apiRequest("/api/cart/items", {
      method: "POST",
      body: { productId: "p1", variantId: "v1", quantity: 2 },
    });

    expect(data).toEqual({ ok: true });
    expect(fetchSpy).toHaveBeenCalledWith(
      "/api/cart/items",
      expect.objectContaining({
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer jwt-abc-123",
        },
        body: JSON.stringify({ productId: "p1", variantId: "v1", quantity: 2 }),
      }),
    );
  });

  it("omits Authorization when auth is false and throws an error with status on failure", async () => {
    localStorage.setItem(TOKEN_KEY, "jwt-abc-123");
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: false,
      status: 401,
      text: async () => JSON.stringify({ message: "Invalid email or password" }),
    });

    await expect(
      apiRequest("/api/auth/login", {
        method: "POST",
        auth: false,
        body: { email: "a@b.com", password: "wrong" },
      }),
    ).rejects.toMatchObject({
      message: "Invalid email or password",
      status: 401,
    });

    const [, init] = fetchSpy.mock.calls[0];
    expect(init.headers.Authorization).toBeUndefined();
  });
});
