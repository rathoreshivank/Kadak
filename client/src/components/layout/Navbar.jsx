import { Link } from "react-router-dom";
import { Menu, Search, ShoppingBag, User, X } from "lucide-react";
import * as Dialog from "@radix-ui/react-dialog";
import { useAuth } from "../../context/AuthContext.jsx";
import { useCartUI } from "../../context/CartUIContext.jsx";
import { useCart } from "../../hooks/useCart.js";
export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const { openCart } = useCartUI();
  const count = useCart().data?.itemCount || 0;
  const links = [
    ["Shop all", "/shop"],
    ["Coffee", "/shop?category=coffee"],
    ["Tea & chai", "/shop?category=tea"],
    ...(!user ? [["Bestsellers", "/shop?sort=popular"]] : []),
  ];
  if (user) links.push(["Orders", "/orders"]);
  if (isAdmin) links.push(["Admin", "/admin/products"]);
  const account = user ? <button onClick={logout}>Logout</button> : <Link to="/login">Login</Link>;
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface">
      <div className="page-shell flex h-header items-center justify-between gap-4">
        <Dialog.Root>
          <Dialog.Trigger className="md:hidden" aria-label="Open menu">
            <Menu strokeWidth={1.5} />
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-50 bg-ink/30" />
            <Dialog.Content
              aria-describedby={undefined}
              className="fixed inset-y-0 left-0 z-50 w-4/5 max-w-xs bg-surface p-6"
            >
              <div className="flex justify-between">
                <Dialog.Title className="text-display">Kadak</Dialog.Title>
                <Dialog.Close aria-label="Close menu">
                  <X strokeWidth={1.5} />
                </Dialog.Close>
              </div>
              <nav className="caps mt-8 grid divide-y divide-border [&>*]:py-5 [&>*]:text-left">
                {links.map(([label, to]) => (
                  <Dialog.Close asChild key={to}>
                    <Link to={to}>{label}</Link>
                  </Dialog.Close>
                ))}
                <Dialog.Close asChild>{account}</Dialog.Close>
              </nav>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
        <Link to="/" className="text-center">
          <span className="block font-display text-[2.125rem] leading-none font-medium uppercase tracking-[.08em]">
            Kadak
          </span>
          <span className="mt-1.5 block text-[10px] uppercase tracking-nav">Coffee & Chai</span>
        </Link>
        <nav
          aria-label="Primary"
          className="hidden gap-4 text-label font-medium uppercase tracking-caps md:flex lg:gap-10 lg:text-nav"
        >
          {links.map(([label, to]) => (
            <Link className="hover:opacity-65" key={to} to={to}>
              {label}
            </Link>
          ))}
        </nav>
        <div className="caps flex items-center gap-5">
          <Link to="/shop#search" aria-label="Search" className="hidden md:block">
            <Search strokeWidth={1.5} size={22} />
          </Link>
          <div className="hidden md:block">
            {user ? (
              account
            ) : (
              <Link to="/login" aria-label="Account">
                <User strokeWidth={1.5} />
              </Link>
            )}
          </div>
          <button
            id="cart-button"
            onClick={openCart}
            aria-label={`Cart, ${count} items`}
            className="relative"
          >
            <ShoppingBag strokeWidth={1.5} />
            {user && count > 0 && (
              <span className="absolute -right-3 -bottom-2 min-w-5 bg-mist px-1 tracking-normal">
                {count}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
