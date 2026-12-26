import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import ProductEditor from "../components/admin/ProductEditor.jsx";
import AdminProductsPage from "../pages/admin/AdminProductsPage.jsx";

const mockGetProductOptions = vi.fn();
const mockGetProductBySlug = vi.fn();
const mockGetProducts = vi.fn();

vi.mock("../api/products.js", () => ({
  getProductOptions: () => mockGetProductOptions(),
  getProductBySlug: (slug) => mockGetProductBySlug(slug),
  getProducts: (params) => mockGetProducts(params),
  createProduct: vi.fn(),
  updateProduct: vi.fn(),
  deleteProduct: vi.fn(),
}));

const productOptions = {
  CATEGORIES: ["coffee", "tea"],
  ROAST_LEVELS: ["Light", "Medium", "Medium Dark", "Dark"],
  TEA_TYPES: ["Black", "Green", "Oolong", "White", "Herbal", "Masala Chai"],
  DRINKING_PREFERENCES: ["With Milk", "Without Milk"],
  FLAVOURS_BY_CATEGORY: {
    coffee: ["Chocolatey", "Nutty", "Floral", "Bold"],
    tea: ["Spiced", "Malty", "Floral", "Bold"],
  },
  CAFFEINE_LEVELS: ["Low", "Medium", "High"],
};

const existingProduct = {
  _id: "prod-99",
  name: "Coorg Estate Roast",
  slug: "coorg-estate-roast",
  description: "Balanced everyday filter coffee.",
  images: [],
  category: "coffee",
  roastLevel: "Medium",
  drinkingPreference: ["With Milk"],
  flavourProfile: ["Chocolatey"],
  tastingNotes: ["Cocoa", "Caramel"],
  quickFacts: { origin: "Coorg", caffeine: "Medium" },
  variants: [
    { _id: "var-250", label: "250g", price: 450, stock: 10 },
    { _id: "var-500", label: "500g", price: 820, stock: 4 },
  ],
};

function wrap(ui) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  mockGetProductOptions.mockReset();
  mockGetProductBySlug.mockReset();
  mockGetProducts.mockReset();
  mockGetProductOptions.mockResolvedValue(productOptions);
  mockGetProductBySlug.mockResolvedValue(existingProduct);
});

describe("Admin ProductEditor", () => {
  it("preserves existing variant _ids when editing a product and omits _id on new variants", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();

    wrap(<ProductEditor slug="coorg-estate-roast" save={onSave} pending={false} />);

    // Wait for editor fields to finish loading
    await screen.findByDisplayValue("Coorg Estate Roast");

    // Add a brand-new 3rd pack size
    await user.click(screen.getByRole("button", { name: /add pack size/i }));

    const pack3 = screen.getByRole("group", { name: "Pack 3" });
    await user.type(within(pack3).getByLabelText(/label/i), "1kg");
    await user.type(within(pack3).getByLabelText(/price/i), "1500");
    const stockInput = within(pack3).getByLabelText(/stock/i);
    await user.clear(stockInput);
    await user.type(stockInput, "6");

    await user.click(screen.getByRole("button", { name: /save product/i }));

    expect(onSave).toHaveBeenCalledTimes(1);
    const savedPayload = onSave.mock.calls[0][0];
    expect(savedPayload.variants).toEqual([
      { _id: "var-250", label: "250g", price: 450, stock: 10 },
      { _id: "var-500", label: "500g", price: 820, stock: 4 },
      { label: "1kg", price: 1500, stock: 6 },
    ]);
  });

  it("blocks the reserved 'options' slug before saving", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();

    wrap(<ProductEditor slug="coorg-estate-roast" save={onSave} pending={false} />);
    await screen.findByDisplayValue("Coorg Estate Roast");

    const slugInput = screen.getByLabelText(/slug/i);
    await user.clear(slugInput);
    await user.type(slugInput, "options");

    await user.click(screen.getByRole("button", { name: /save product/i }));

    expect(
      screen.getByText("Choose a different slug. Options is reserved."),
    ).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();
  });
});

describe("AdminProductsPage category filter", () => {
  it("switches between All, Coffee, and Tea categories and passes the filter to the API", async () => {
    const user = userEvent.setup();
    mockGetProducts.mockResolvedValue({
      products: [
        {
          _id: "p1",
          name: "Malabar Coffee",
          slug: "malabar-coffee",
          category: "coffee",
          basePrice: 499,
          images: [],
        },
      ],
      page: 1,
      totalPages: 1,
      total: 120,
    });

    wrap(<AdminProductsPage />);

    expect(await screen.findByText("120 products")).toBeInTheDocument();
    expect(mockGetProducts).toHaveBeenLastCalledWith({ page: 1, limit: 50 });

    const coffeeBtn = screen.getByRole("button", { name: "Coffee" });
    await user.click(coffeeBtn);
    await waitFor(() => {
      expect(mockGetProducts).toHaveBeenLastCalledWith({
        page: 1,
        limit: 50,
        category: "coffee",
      });
    });
    expect(coffeeBtn).toHaveAttribute("aria-pressed", "true");

    const teaBtn = screen.getByRole("button", { name: "Tea" });
    await user.click(teaBtn);
    await waitFor(() => {
      expect(mockGetProducts).toHaveBeenLastCalledWith({
        page: 1,
        limit: 50,
        category: "tea",
      });
    });
    expect(teaBtn).toHaveAttribute("aria-pressed", "true");
  });
});
