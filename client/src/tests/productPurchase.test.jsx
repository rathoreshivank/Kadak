import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import ProductPurchase from "../components/product/ProductPurchase.jsx";
import ProductImage from "../components/product/ProductImage.jsx";

const mockAddItem = vi.fn();

vi.mock("../hooks/useCart.js", () => ({
  useCart: () => ({ busy: false, addItem: mockAddItem }),
}));

vi.mock("../context/AuthContext.jsx", () => ({
  useAuth: () => ({ isLoading: false }),
}));

const sampleProduct = {
  _id: "prod-1",
  name: "Malabar Monsooned Reserve",
  slug: "malabar-monsooned-reserve",
  category: "coffee",
  roastLevel: "Medium Dark",
  description: "Low acidity coffee with syrupy body.",
  images: [
    "https://res.cloudinary.com/demo/image/upload/v1/kadak/products/coffee-1.jpg",
    "https://res.cloudinary.com/demo/image/upload/v1/kadak/products/coffee-2.jpg",
  ],
  drinkingPreference: ["With Milk"],
  flavourProfile: ["Chocolatey", "Nutty"],
  tastingNotes: ["Dark Cocoa", "Hazelnut"],
  quickFacts: { origin: "Chikmagalur, Karnataka", caffeine: "Medium" },
  basePrice: 499,
  variants: [
    { _id: "v-soldout", label: "100g", price: 249, stock: 0 },
    { _id: "v-250", label: "250g", price: 499, stock: 3 },
    { _id: "v-500", label: "500g", price: 899, stock: 12 },
  ],
};

beforeEach(() => {
  mockAddItem.mockReset();
});

describe("ProductImage", () => {
  it("renders responsive Cloudinary srcSet and prioritizes primary images", () => {
    const { rerender } = render(<ProductImage product={sampleProduct} primary />);
    const primaryImg = screen.getByRole("img", { name: "Malabar Monsooned Reserve" });

    expect(primaryImg).toHaveAttribute("fetchpriority", "high");
    expect(primaryImg).not.toHaveAttribute("loading", "lazy");
    expect(primaryImg.getAttribute("srcset")).toContain("w_640");
    expect(primaryImg.getAttribute("srcset")).toContain("w_1100");

    // Non-primary card image should lazy-load with card sizes
    rerender(<ProductImage product={sampleProduct} />);
    const cardImg = screen.getByRole("img", { name: "Malabar Monsooned Reserve" });
    expect(cardImg).toHaveAttribute("loading", "lazy");
    expect(cardImg.getAttribute("srcset")).toContain("w_360");
    expect(cardImg.getAttribute("srcset")).toContain("w_540");

    // Image load error falls back to the linen placeholder without crashing
    fireEvent.error(cardImg);
    expect(screen.getByText(/medium dark roast/i)).toBeInTheDocument();
  });
});

describe("ProductPurchase & VariantSelector", () => {
  it("auto-selects the first in-stock pack, updates price on switch, and submits exact cart payload", async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <ProductPurchase product={sampleProduct} />
      </MemoryRouter>,
    );

    // 100g is sold out and disabled; 250g should be selected automatically
    const btn100 = screen.getByRole("button", { name: /100g.*Sold out/i });
    const btn250 = screen.getByRole("button", { name: /250g.*₹499/i });
    const btn500 = screen.getByRole("button", { name: /500g.*₹899/i });

    expect(btn100).toBeDisabled();
    expect(btn250).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("Only 3 left")).toBeInTheDocument();
    expect(screen.getByText("₹499")).toBeInTheDocument();

    // Increase quantity to 2, then add to cart
    await user.click(screen.getByRole("button", { name: /increase quantity/i }));
    await user.click(screen.getByRole("button", { name: /add to cart/i }));

    expect(mockAddItem).toHaveBeenCalledWith(
      { productId: "prod-1", variantId: "v-250", quantity: 2 },
      undefined,
    );

    // Switch to 500g pack -> price changes to ₹899, stock text updates, qty resets to 1
    await user.click(btn500);
    expect(btn500).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("₹899")).toBeInTheDocument();
    expect(screen.getByText("In stock")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /add to cart/i }));
    expect(mockAddItem).toHaveBeenLastCalledWith(
      { productId: "prod-1", variantId: "v-500", quantity: 1 },
      undefined,
    );
  });

  it("disables Add to Cart and shows Sold Out when all variants have zero stock", () => {
    const soldOutProduct = {
      ...sampleProduct,
      variants: [{ _id: "v-1", label: "250g", price: 499, stock: 0 }],
    };

    render(
      <MemoryRouter>
        <ProductPurchase product={soldOutProduct} />
      </MemoryRouter>,
    );

    const submitBtn = screen.getByRole("button", { name: /^sold out$/i });
    expect(submitBtn).toBeDisabled();
  });
});
