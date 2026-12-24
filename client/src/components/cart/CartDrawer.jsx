import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { useCartUI } from "../../context/CartUIContext.jsx";

// Unstyled Radix Dialog gives Esc close, backdrop click, scroll lock, and focus trap
// while keeping 100% Kadak square styling (zero default UI library styles).
export default function CartDrawer() {
  const { isCartOpen, closeCart } = useCartUI();

  return (
    <Dialog.Root open={isCartOpen} onOpenChange={(open) => !open && closeCart()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-ink/35" />
        <Dialog.Content className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-border bg-surface p-6 outline-none">
          <div className="flex items-center justify-between border-b border-border pb-4">
            <Dialog.Title className="font-sans text-nav font-semibold uppercase tracking-caps text-ink">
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
          <p className="mt-6 text-body text-muted">
            Your cart is currently empty. Live cart items connect in Stage 4.
          </p>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
