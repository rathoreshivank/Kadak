import { Link } from "react-router-dom";
import { ShoppingBag, User } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useCartUI } from "../../context/CartUIContext.jsx";

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const { openCart } = useCartUI();

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface">
      <div className="page-shell flex h-header items-center justify-between gap-6">
        <Link
          to="/"
          className="font-display text-[1.875rem] font-normal uppercase leading-none tracking-[0.06em] text-ink"
        >
          Kadak
        </Link>

        <nav
          aria-label="Primary"
          className="hidden items-center gap-8 text-nav font-medium uppercase tracking-nav text-ink md:flex"
        >
          <Link to="/shop" className="hover:opacity-65">
            Shop
          </Link>
          {user && (
            <Link to="/orders" className="hover:opacity-65">
              Orders
            </Link>
          )}
          {isAdmin && (
            <Link to="/admin/products" className="hover:opacity-65">
              Admin
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-5 text-ink">
          {user ? (
            <button
              type="button"
              onClick={logout}
              className="cursor-pointer text-nav font-medium uppercase tracking-caps hover:opacity-65"
            >
              Logout
            </button>
          ) : (
            <Link
              to="/login"
              aria-label="Account"
              className="inline-flex items-center gap-1.5 hover:opacity-65"
            >
              <User className="h-[18px] w-[18px]" strokeWidth={1.5} />
            </Link>
          )}
          <button
            type="button"
            onClick={openCart}
            aria-label="Cart"
            className="inline-flex cursor-pointer items-center hover:opacity-65"
          >
            <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </header>
  );
}
