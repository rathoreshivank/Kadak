import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useCart } from "../hooks/useCart.js";
import { TOKEN_KEY } from "../api/client.js";

const mockGetCart = vi.fn();
const mockUpdateCartItem = vi.fn();
const mockToastError = vi.fn();
const mockToastInfo = vi.fn();
const mockOpenCart = vi.fn();
const mockNavigate = vi.fn();

const stableUser = { _id: "u1", name: "Meera", role: "user" };
const mockUseAuth = vi.fn();

vi.mock("../api/cart.js", () => ({
  getCart: () => mockGetCart(),
  addCartItem: vi.fn(),
  updateCartItem: (...args) => mockUpdateCartItem(...args),
  removeCartItem: vi.fn(),
  clearCart: vi.fn(),
}));

vi.mock("../context/AuthContext.jsx", () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock("../context/CartUIContext.jsx", () => ({
  useCartUI: () => ({ openCart: mockOpenCart }),
}));

vi.mock("sonner", () => ({
  toast: {
    error: (...args) => mockToastError(...args),
    info: (...args) => mockToastInfo(...args),
  },
}));

vi.mock("react-router-dom", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

function createWrapper(queryClient) {
  return function Wrapper({ children }) {
    return (
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={["/products/malabar"]}>
          {children}
        </MemoryRouter>
      </QueryClientProvider>
    );
  };
}

beforeEach(() => {
  localStorage.setItem(TOKEN_KEY, "tok-1");
  mockGetCart.mockReset();
  mockUpdateCartItem.mockReset();
  mockToastError.mockReset();
  mockToastInfo.mockReset();
  mockOpenCart.mockReset();
  mockNavigate.mockReset();
  mockUseAuth.mockReturnValue({
    isAuthenticated: true,
    user: stableUser,
    token: "tok-1",
  });
});

describe("useCart optimistic updates & guest redirect", () => {
  it("optimistically updates cart totals immediately and rolls back with a toast if the API rejects", async () => {
    const initialCart = {
      items: [
        {
          _id: "line-1",
          productId: "p-1",
          name: "Malabar Coffee",
          price: 500,
          quantity: 1,
          stock: 2,
          lineTotal: 500,
        },
      ],
      itemCount: 1,
      subtotal: 500,
    };

    mockGetCart.mockResolvedValue(initialCart);

    let rejectMutation;
    mockUpdateCartItem.mockImplementation(
      () =>
        new Promise((_resolve, reject) => {
          rejectMutation = reject;
        }),
    );

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    const { result } = renderHook(() => useCart(), {
      wrapper: createWrapper(queryClient),
    });

    await waitFor(() => {
      expect(result.current.data?.subtotal).toBe(500);
    });

    // Trigger quantity update from 1 -> 3 while request is still in-flight
    act(() => {
      result.current.updateItem("line-1", 3);
    });

    // UI cache should update immediately (optimistic update)
    await waitFor(() => {
      expect(result.current.data?.itemCount).toBe(3);
      expect(result.current.data?.subtotal).toBe(1500);
    });

    // Now simulate server rejecting because only 2 are left in stock
    act(() => {
      rejectMutation(new Error("Only 2 left in stock"));
    });

    // Cache rolls back cleanly to 1 / ₹500 and error toast fires
    await waitFor(() => {
      expect(result.current.data?.itemCount).toBe(1);
      expect(result.current.data?.subtotal).toBe(500);
      expect(mockToastError).toHaveBeenCalledWith("Only 2 left in stock");
    });
  });

  it("redirects guests to /login with the current URL when adding to cart", () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: false,
      user: null,
      token: null,
    });

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    const { result } = renderHook(() => useCart(), {
      wrapper: createWrapper(queryClient),
    });

    act(() => {
      result.current.addItem({ productId: "p-1", variantId: "v-1", quantity: 1 });
    });

    expect(mockToastInfo).toHaveBeenCalledWith(
      "Please sign in to add items to your cart",
    );
    expect(mockNavigate).toHaveBeenCalledWith("/login", {
      state: { from: "/products/malabar" },
    });
  });
});
