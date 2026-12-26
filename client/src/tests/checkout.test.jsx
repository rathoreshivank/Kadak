import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import CheckoutPage from "../pages/CheckoutPage.jsx";
import { TOKEN_KEY } from "../api/client.js";

const mockUseCart = vi.fn();
const mockCreateOrder = vi.fn();
const mockVerifyPayment = vi.fn();
const mockLoadRazorpay = vi.fn();

vi.mock("../hooks/useCart.js", () => ({
  useCart: () => mockUseCart(),
}));

vi.mock("../context/AuthContext.jsx", () => ({
  useAuth: () => ({
    user: { _id: "u1", name: "Aarav Sharma", email: "aarav@kadak.test" },
    token: "valid-token",
  }),
}));

vi.mock("../api/orders.js", () => ({
  createOrder: (...args) => mockCreateOrder(...args),
  verifyPayment: (...args) => mockVerifyPayment(...args),
}));

vi.mock("../utils/loadRazorpay.js", () => ({
  loadRazorpay: () => mockLoadRazorpay(),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
}));

const sampleCart = {
  items: [
    {
      _id: "item-1",
      productId: "p-1",
      name: "Kadak Masala Chai",
      variantLabel: "250g",
      price: 299,
      quantity: 2,
      stock: 10,
      lineTotal: 598,
    },
  ],
  itemCount: 2,
  subtotal: 598,
};

function renderCheckout() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={["/checkout"]}>
        <Routes>
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/orders/:id" element={<div>Order Receipt Page</div>} />
          <Route path="/shop" element={<div>Shop Page</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

async function fillValidAddress(user) {
  await user.type(screen.getByLabelText(/phone/i), "9876543210");
  await user.type(screen.getByLabelText(/street address/i), "42 MG Road");
  await user.type(screen.getByLabelText(/city/i), "Bengaluru");
  await user.type(screen.getByLabelText(/state/i), "Karnataka");
  await user.type(screen.getByLabelText(/pincode/i), "560001");
}

beforeEach(() => {
  localStorage.setItem(TOKEN_KEY, "valid-token");
  mockUseCart.mockReturnValue({ data: sampleCart, error: null, busy: false });
  mockCreateOrder.mockReset();
  mockVerifyPayment.mockReset();
  mockLoadRazorpay.mockReset();
  mockLoadRazorpay.mockResolvedValue(true);
});

afterEach(() => {
  delete window.Razorpay;
});

describe("CheckoutPage", () => {
  it("shows empty state when the cart has no items", () => {
    mockUseCart.mockReturnValue({
      data: { items: [], itemCount: 0, subtotal: 0 },
      error: null,
      busy: false,
    });

    renderCheckout();
    expect(screen.getByText(/your cart is empty/i)).toBeInTheDocument();
  });

  it("validates missing fields, 10-digit phone, and 6-digit pincode before calling API", async () => {
    const user = userEvent.setup();
    renderCheckout();

    // Missing address fields
    await user.click(screen.getByRole("button", { name: /pay with razorpay/i }));
    expect(screen.getByText("Complete all six address fields.")).toBeInTheDocument();

    // Invalid phone number
    await user.type(screen.getByLabelText(/phone/i), "12345");
    await user.type(screen.getByLabelText(/street address/i), "42 MG Road");
    await user.type(screen.getByLabelText(/city/i), "Bengaluru");
    await user.type(screen.getByLabelText(/state/i), "Karnataka");
    await user.type(screen.getByLabelText(/pincode/i), "560001");
    await user.click(screen.getByRole("button", { name: /pay with razorpay/i }));
    expect(screen.getByText("Enter a 10-digit phone number.")).toBeInTheDocument();

    // Fix phone, break pincode
    const phoneInput = screen.getByLabelText(/phone/i);
    await user.clear(phoneInput);
    await user.type(phoneInput, "9876543210");
    const pinInput = screen.getByLabelText(/pincode/i);
    await user.clear(pinInput);
    await user.type(pinInput, "5600");
    await user.click(screen.getByRole("button", { name: /pay with razorpay/i }));
    expect(screen.getByText("Enter a 6-digit pincode.")).toBeInTheDocument();

    expect(mockCreateOrder).not.toHaveBeenCalled();
  });

  it("places a Cash on Delivery order and navigates to the order receipt", async () => {
    const user = userEvent.setup();
    mockCreateOrder.mockResolvedValue({ order: { _id: "ord-cod-1" } });

    renderCheckout();
    await fillValidAddress(user);

    await user.click(screen.getByRole("radio", { name: /cash on delivery/i }));
    const submitBtn = screen.getByRole("button", { name: /place cod order/i });
    await user.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText("Order Receipt Page")).toBeInTheDocument();
    });

    expect(mockCreateOrder).toHaveBeenCalledWith(
      {
        fullName: "Aarav Sharma",
        phone: "9876543210",
        line1: "42 MG Road",
        city: "Bengaluru",
        state: "Karnataka",
        pincode: "560001",
      },
      "cod",
    );
  });

  it("opens Razorpay checkout, verifies payment callback, and navigates to receipt", async () => {
    const user = userEvent.setup();
    mockCreateOrder.mockResolvedValue({
      order: { _id: "ord-rzp-1" },
      razorpayOrder: { id: "order_rzp_123", amount: 59800, currency: "INR" },
      keyId: "rzp_test_key",
    });
    mockVerifyPayment.mockResolvedValue({ message: "Payment verified" });

    // Stub window.Razorpay to immediately run the payment success handler on open()
    window.Razorpay = vi.fn(function FakeRazorpay(options) {
      this.on = vi.fn();
      this.open = () => {
        options.handler({
          razorpay_order_id: "order_rzp_123",
          razorpay_payment_id: "pay_rzp_456",
          razorpay_signature: "sig_789",
        });
      };
    });

    renderCheckout();
    await fillValidAddress(user);
    await user.click(screen.getByRole("button", { name: /pay with razorpay/i }));

    await waitFor(() => {
      expect(screen.getByText("Order Receipt Page")).toBeInTheDocument();
    });

    expect(mockCreateOrder).toHaveBeenCalledWith(expect.any(Object), "razorpay");
    expect(mockVerifyPayment).toHaveBeenCalledWith({
      razorpay_order_id: "order_rzp_123",
      razorpay_payment_id: "pay_rzp_456",
      razorpay_signature: "sig_789",
    });
  });

  it("blocks submission when a cart item exceeds live stock", () => {
    mockUseCart.mockReturnValue({
      data: {
        items: [{ ...sampleCart.items[0], quantity: 5, stock: 2 }],
        itemCount: 5,
        subtotal: 1495,
      },
      error: null,
      busy: false,
    });

    renderCheckout();
    expect(
      screen.getByText("Adjust unavailable quantities in your cart."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /pay with razorpay/i }),
    ).toBeDisabled();
  });
});
