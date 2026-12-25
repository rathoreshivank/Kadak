import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { useState } from "react";
export default function Modal({ title, onClose, children, small }) {
  const [trigger] = useState(() => document.activeElement);
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-ink/30 p-3 md:p-8">
          <Dialog.Content
            onCloseAutoFocus={(e) => {
              e.preventDefault();
              trigger?.focus();
            }}
            aria-describedby={undefined}
            className={`w-full min-w-0 bg-surface p-5 md:p-9 ${small ? "max-w-md" : "max-w-4xl"}`}
          >
            <div className="mb-6 flex items-center justify-between border-b border-border pb-4">
              <Dialog.Title className="caps">{title}</Dialog.Title>
              <Dialog.Close aria-label="Close">
                <X strokeWidth={1.5} />
              </Dialog.Close>
            </div>
            {children}
          </Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
