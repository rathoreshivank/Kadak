import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { useCartUI } from "../../context/CartUIContext.jsx";

import { Link, useLocation, useNavigate } from "react-router-dom";
import { useCart } from "../../hooks/useCart.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { formatCurrency } from "../../utils/formatCurrency.js";
import Skeleton from "../ui/Skeleton.jsx";
import EmptyState from "../ui/EmptyState.jsx";
import ErrorMessage from "../ui/ErrorMessage.jsx";
import Button from "../ui/Button.jsx";
import CartItemRow from "./CartItemRow.jsx";
// Unstyled Radix Dialog gives Esc close, backdrop click, scroll lock, and focus trap
// while keeping 100% Kadak square styling (zero default UI library styles).
export default function CartDrawer() {
  const { isCartOpen, closeCart } = useCartUI();

  const { isAuthenticated, isLoading } = useAuth();
  const cart = useCart();
  const { data, error, busy } = cart;
  const location = useLocation();
  const navigate = useNavigate();
  const from = location.state?.from || location.pathname + location.search;
  return (
    <Dialog.Root open={isCartOpen} onOpenChange={(open) => !open && closeCart()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-ink/25" />
        <Dialog.Content
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            document.getElementById("cart-button")?.focus();
          }}
          className="fixed inset-y-0 right-0 z-50 flex w-full max-w-lg flex-col border-l border-border bg-surface p-6 sm:p-8 outline-none"
        >
          <div className="flex items-center justify-between border-b border-border pb-4">
            <Dialog.Title className="font-sans text-2xl font-medium uppercase tracking-caps text-ink">
              Cart
            </Dialog.Title>
            <Dialog.Close
              aria-label="Close cart"
              className="cursor-pointer text-ink hover:opacity-65"
            >
              <X className="h-5 w-5" strokeWidth={1.5} />
            </Dialog.Close>
          </div>
          <Dialog.Description className="sr-only">
            Shopping cart drawer showing selected items and subtotal.
          </Dialog.Description>
          {isLoading || cart.isLoading ? (
            <Skeleton rows={2} height="h-36" columns={2} />
          ) : !isAuthenticated ? (
            <div className="mt-10 space-y-5 text-center">
              <h2 className="text-display">Sign in to see your cart</h2>
              <Link className="action w-full" onClick={closeCart} state={{ from }} to="/login">
                Sign in
              </Link>
              <Link
                className="caps block underline underline-offset-4"
                onClick={closeCart}
                state={{ from }}
                to="/register"
              >
                Create account
              </Link>
            </div>
          ) : error ? (
            <>
              <ErrorMessage message={error.message} />
              <button className="action" onClick={() => cart.refetch()}>
                Retry
              </button>
            </>
          ) : !data?.items.length ? (
            <EmptyState
              title="Your cart is empty"
              action={
                <Link to="/shop" onClick={closeCart} className="action">
                  Shop Coffee & Chai
                </Link>
              }
            />
          ) : (
            <>
              <ul className="min-h-0 flex-1 overflow-y-auto">
                {data.items.map((item) => (
                  <CartItemRow key={item._id} item={item} cart={cart} closeCart={closeCart} />
                ))}
              </ul>
              <div className="space-y-4 border-t border-border pt-4">
                <button
                  className="caps underline underline-offset-4"
                  disabled={busy}
                  onClick={cart.clearCart}
                >
                  Clear cart
                </button>
                <p className="flex justify-between">
                  <span className="caps">Subtotal</span>
                  <strong>{formatCurrency(data.subtotal)}</strong>
                </p>
                <p className="text-sm text-muted">Prices and stock are verified at checkout.</p>
                <Button
                  className="w-full"
                  disabled={busy || data.items.some((i) => i.quantity > i.stock)}
                  onClick={() => {
                    closeCart();
                    navigate("/checkout");
                  }}
                >
                  Proceed to checkout
                </Button>
              </div>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
