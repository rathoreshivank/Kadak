import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ClipboardList,
  LogOut,
  Menu,
  Package,
  Search,
  ShieldCheck,
  ShoppingBag,
  User,
  X,
} from "lucide-react";
import * as Dialog from "@radix-ui/react-dialog";
import { useAuth } from "../../context/AuthContext.jsx";
import { useCartUI } from "../../context/CartUIContext.jsx";
import { useCart } from "../../hooks/useCart.js";
import BrandLogo from "./BrandLogo.jsx";

const navItems = [
  { label: "Shop All", to: "/shop", match: (p, q) => p === "/shop" && !q.get("category") && q.get("sort") !== "popular" },
  { label: "Coffee", to: "/shop?category=coffee", match: (p, q) => p === "/shop" && q.get("category") === "coffee" },
  { label: "Tea & Chai", to: "/shop?category=tea", match: (p, q) => p === "/shop" && q.get("category") === "tea" },
  { label: "Bestsellers", to: "/shop?sort=popular", match: (p, q) => p === "/shop" && q.get("sort") === "popular" },
];

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const { openCart } = useCartUI();
  const count = useCart().data?.itemCount || 0;
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  // Close account dropdown on outside click or Escape key
  useEffect(() => {
    if (!menuOpen) return;
    function onPointerDown(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    }
    function onKeyDown(e) {
      if (e.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-40 bg-surface">
      <div className="mx-auto max-w-page border-b border-border">
      <div className="page-shell grid h-[4.5rem] grid-cols-[1fr_auto_1fr] items-center gap-4 lg:flex lg:h-[4.75rem] lg:justify-between lg:gap-6">
        {/* Mobile menu button */}
        <Dialog.Root>
          <Dialog.Trigger className="justify-self-start p-1 lg:hidden" aria-label="Open menu">
            <Menu strokeWidth={1.5} size={22} />
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-50 bg-ink/30" />
            <Dialog.Content
              aria-describedby={undefined}
              className="fixed inset-y-0 left-0 z-50 flex w-4/5 max-w-xs flex-col bg-surface p-6"
            >
              <div className="flex items-center justify-between border-b border-border pb-4">
                <Dialog.Title className="sr-only">Menu</Dialog.Title>
                <BrandLogo compact />
                <Dialog.Close aria-label="Close menu">
                  <X strokeWidth={1.5} size={20} />
                </Dialog.Close>
              </div>
              <nav className="mt-6 flex flex-col divide-y divide-border text-sm font-medium text-ink">
                {navItems.map(({ label, to }) => (
                  <Dialog.Close asChild key={to}>
                    <Link to={to} className="py-3.5 hover:opacity-70">
                      {label}
                    </Link>
                  </Dialog.Close>
                ))}
                {user && (
                  <Dialog.Close asChild>
                    <Link to="/orders" className="py-3.5 hover:opacity-70">
                      My Orders
                    </Link>
                  </Dialog.Close>
                )}
                {isAdmin && (
                  <>
                    <Dialog.Close asChild>
                      <Link to="/admin/products" className="py-3.5 hover:opacity-70">
                        Admin · Products
                      </Link>
                    </Dialog.Close>
                    <Dialog.Close asChild>
                      <Link to="/admin/orders" className="py-3.5 hover:opacity-70">
                        Admin · Orders
                      </Link>
                    </Dialog.Close>
                  </>
                )}
              </nav>
              <div className="mt-auto border-t border-border pt-4">
                {user ? (
                  <div className="space-y-3">
                    <p className="text-xs text-muted">
                      Signed in as <span className="font-medium text-ink">{user.name}</span>
                    </p>
                    <Dialog.Close asChild>
                      <button
                        type="button"
                        onClick={logout}
                        className="inline-flex items-center gap-2 text-sm font-medium text-sold-out"
                      >
                        <LogOut size={15} strokeWidth={1.5} />
                        Sign out
                      </button>
                    </Dialog.Close>
                  </div>
                ) : (
                  <Dialog.Close asChild>
                    <Link to="/login" className="action w-full">
                      Sign in
                    </Link>
                  </Dialog.Close>
                )}
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>

        {/* Brand logo */}
        <Link to="/" aria-label="Kadak home" className="shrink-0 justify-self-center hover:opacity-85">
          <BrandLogo />
        </Link>

        {/* Centered storefront links */}
        <nav
          aria-label="Primary"
          className="hidden items-center gap-9 lg:flex xl:gap-11"
        >
          {navItems.map(({ label, to, match }) => {
            const active = match(location.pathname, searchParams);
            return (
              <Link
                key={to}
                to={to}
                className={`relative py-2 font-sans text-[0.875rem] font-bold uppercase tracking-[0.09em] text-ink transition-opacity ${
                  active
                    ? "after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-ink"
                    : "hover:opacity-65"
                }`}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        {/* Right utility icons */}
        <div className="flex items-center justify-self-end gap-3 text-ink sm:gap-5">
          <Link
            to="/shop#search"
            aria-label="Search products"
            className="inline-flex p-1 hover:opacity-65"
          >
            <Search strokeWidth={1.5} size={20} />
          </Link>

          {/* Account icon — links to login when signed out, opens options menu when signed in */}
          <div className="relative" ref={menuRef}>
            {user ? (
              <>
                <button
                  type="button"
                  aria-label="Account menu"
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                  onClick={() => setMenuOpen((open) => !open)}
                  className="inline-flex items-center p-1 text-ink hover:opacity-65"
                >
                  <User strokeWidth={1.5} size={20} />
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-3 w-56 rounded-none border border-border bg-surface text-left"
                  >
                    <div className="border-b border-border bg-bg-warm px-4 py-3">
                      <p className="truncate text-sm font-medium text-ink">{user.name}</p>
                      <p className="truncate text-xs text-muted">{user.email}</p>
                    </div>
                    <div className="py-1.5 text-sm text-ink">
                      <Link
                        role="menuitem"
                        to="/orders"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 hover:bg-bg-subtle"
                      >
                        <Package size={15} strokeWidth={1.5} />
                        My Orders
                      </Link>
                      {isAdmin && (
                        <>
                          <Link
                            role="menuitem"
                            to="/admin/products"
                            onClick={() => setMenuOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2.5 hover:bg-bg-subtle"
                          >
                            <ShieldCheck size={15} strokeWidth={1.5} />
                            Admin · Products
                          </Link>
                          <Link
                            role="menuitem"
                            to="/admin/orders"
                            onClick={() => setMenuOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2.5 hover:bg-bg-subtle"
                          >
                            <ClipboardList size={15} strokeWidth={1.5} />
                            Admin · Orders
                          </Link>
                        </>
                      )}
                    </div>
                    <div className="border-t border-border py-1.5">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpen(false);
                          logout();
                        }}
                        className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm text-sold-out hover:bg-bg-subtle"
                      >
                        <LogOut size={15} strokeWidth={1.5} />
                        Sign out
                      </button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <Link
                to="/login"
                aria-label="Sign in"
                className="inline-flex p-1 hover:opacity-65"
              >
                <User strokeWidth={1.5} size={20} />
              </Link>
            )}
          </div>

          <button
            id="cart-button"
            type="button"
            onClick={openCart}
            aria-label={`Cart, ${count} items`}
            className="relative inline-flex p-1 hover:opacity-65"
          >
            <ShoppingBag strokeWidth={1.5} size={20} />
            {user && count > 0 && (
              <span className="absolute -right-1.5 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-ink px-1 text-[10px] font-semibold leading-none text-surface">
                {count}
              </span>
            )}
          </button>
        </div>
      </div>
      </div>
    </header>
  );
}
