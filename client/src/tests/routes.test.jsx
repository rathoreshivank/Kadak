import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import ProtectedRoute from "../components/layout/ProtectedRoute.jsx";
import AdminRoute from "../components/layout/AdminRoute.jsx";

const mockUseAuth = vi.fn();

vi.mock("../context/AuthContext.jsx", () => ({
  useAuth: () => mockUseAuth(),
}));

function LoginProbe() {
  const location = useLocation();
  return <div data-testid="login-page">from:{location.state?.from || "none"}</div>;
}

beforeEach(() => {
  mockUseAuth.mockReset();
});

describe("ProtectedRoute & AdminRoute", () => {
  it("redirects guests from protected pages to /login and preserves the return path", () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: false,
      isAdmin: false,
      isLoading: false,
    });

    render(
      <MemoryRouter initialEntries={["/checkout?from=cart"]}>
        <Routes>
          <Route element={<ProtectedRoute />}>
            <Route path="/checkout" element={<div>Checkout Page</div>} />
          </Route>
          <Route path="/login" element={<LoginProbe />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByTestId("login-page")).toHaveTextContent(
      "from:/checkout?from=cart",
    );
    expect(screen.queryByText("Checkout Page")).not.toBeInTheDocument();
  });

  it("renders protected content for signed-in users and shows a skeleton while loading", () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: false,
      isAdmin: false,
      isLoading: true,
    });

    const { rerender } = render(
      <MemoryRouter initialEntries={["/orders"]}>
        <Routes>
          <Route element={<ProtectedRoute />}>
            <Route path="/orders" element={<div>Orders Page</div>} />
          </Route>
          <Route path="/login" element={<LoginProbe />} />
        </Routes>
      </MemoryRouter>,
    );

    // Should not redirect while session is still hydrating
    expect(screen.queryByTestId("login-page")).not.toBeInTheDocument();
    expect(screen.queryByText("Orders Page")).not.toBeInTheDocument();

    mockUseAuth.mockReturnValue({
      isAuthenticated: true,
      isAdmin: false,
      isLoading: false,
    });

    rerender(
      <MemoryRouter initialEntries={["/orders"]}>
        <Routes>
          <Route element={<ProtectedRoute />}>
            <Route path="/orders" element={<div>Orders Page</div>} />
          </Route>
          <Route path="/login" element={<LoginProbe />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText("Orders Page")).toBeInTheDocument();
  });

  it("blocks regular users from admin routes while letting admins through", () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: true,
      isAdmin: false,
      isLoading: false,
    });

    const first = render(
      <MemoryRouter initialEntries={["/admin/products"]}>
        <Routes>
          <Route path="/" element={<div>Home Page</div>} />
          <Route element={<AdminRoute />}>
            <Route path="/admin/products" element={<div>Admin Products</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText("Home Page")).toBeInTheDocument();
    expect(screen.queryByText("Admin Products")).not.toBeInTheDocument();
    first.unmount();

    mockUseAuth.mockReturnValue({
      isAuthenticated: true,
      isAdmin: true,
      isLoading: false,
    });

    render(
      <MemoryRouter initialEntries={["/admin/products"]}>
        <Routes>
          <Route path="/" element={<div>Home Page</div>} />
          <Route element={<AdminRoute />}>
            <Route path="/admin/products" element={<div>Admin Products</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText("Admin Products")).toBeInTheDocument();
  });
});
