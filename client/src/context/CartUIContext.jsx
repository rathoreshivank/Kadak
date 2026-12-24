import { createContext, useContext, useState } from "react";

const CartUIContext = createContext(null);

export function CartUIProvider({ children }) {
  const [isCartOpen, setIsCartOpen] = useState(false);

  return (
    <CartUIContext.Provider
      value={{
        isCartOpen,
        openCart: () => setIsCartOpen(true),
        closeCart: () => setIsCartOpen(false),
        toggleCart: () => setIsCartOpen((prev) => !prev),
      }}
    >
      {children}
    </CartUIContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCartUI() {
  const context = useContext(CartUIContext);
  if (!context) {
    throw new Error("useCartUI must be used inside <CartUIProvider>");
  }
  return context;
}
