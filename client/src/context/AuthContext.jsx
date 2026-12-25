import { useCallback, createContext, useContext, useEffect, useState } from "react";
import { TOKEN_KEY } from "../api/client.js";
import * as authApi from "../api/auth.js";

import { useQueryClient } from "@tanstack/react-query";
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const client = useQueryClient();
  const clearPrivate = useCallback(() => {
    for (const key of ["cart", "orders", "order", "adminOrders"]) {
      client.removeQueries({ queryKey: [key] });
    }
  }, [client]);
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(null);
  const isLoading = Boolean(token) && !user;

  useEffect(() => {
    function sync(event) {
      if (event.key !== TOKEN_KEY && event.key !== null) return;
      clearPrivate();
      setUser(null);
      setToken(localStorage.getItem(TOKEN_KEY));
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [clearPrivate]);

  useEffect(() => {
    if (!token || user) return;

    let active = true;
    authApi
      .getMe()
      .then((data) => {
        if (active) setUser(data.user);
      })
      .catch(() => {
        if (!active || localStorage.getItem(TOKEN_KEY) !== token) return;
        localStorage.removeItem(TOKEN_KEY);
        setToken(null);
        setUser(null);
      });

    return () => {
      active = false;
    };
  }, [token, user]);

  const persistAuth = (data) => {
    clearPrivate();
    localStorage.setItem(TOKEN_KEY, data.token);
    setToken(data.token);
    setUser(data.user);
  };

  const login = async (credentials) => {
    const data = await authApi.login(credentials);
    persistAuth(data);
    return data;
  };

  const register = async (payload) => {
    const data = await authApi.register(payload);
    persistAuth(data);
    return data;
  };

  const logout = () => {
    clearPrivate();
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === "admin",
        isLoading,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }
  return context;
}
