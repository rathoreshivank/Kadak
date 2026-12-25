import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { AuthProvider } from "./context/AuthContext.jsx";
import { CartUIProvider } from "./context/CartUIContext.jsx";
import App from "./App.jsx";
import "./index.css";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000, // keep API results fresh for 1 min (instant back-navigation)
      retry: 1,
    },
  },
});

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <CartUIProvider>
            <App />
            <Toaster
              position="bottom-right"
              toastOptions={{
                style: {
                  borderRadius: 0,
                  boxShadow: "none",
                  fontFamily: "var(--font-sans)",
                  borderColor: "var(--color-border)",
                },
              }}
            />
          </CartUIProvider>
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
