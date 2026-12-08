import { createContext, useContext, useState, useCallback } from "react";
import adminClient from "../api/adminClient";

const AdminAuthContext = createContext(null);

export function AdminAuthProvider({ children }) {
  const [admin, setAdmin] = useState(() => {
    const stored = localStorage.getItem("pizza_admin_user");
    return stored ? JSON.parse(stored) : null;
  });

  const login = useCallback(async (email, password) => {
    const { data } = await adminClient.post("/admin/login", {
      email,
      password,
    });
    localStorage.setItem("pizza_admin_token", data.token);
    localStorage.setItem("pizza_admin_user", JSON.stringify(data.user));
    setAdmin(data.user);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("pizza_admin_token");
    localStorage.removeItem("pizza_admin_user");
    setAdmin(null);
  }, []);

  return (
    <AdminAuthContext.Provider value={{ admin, login, logout }}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx)
    throw new Error("useAdminAuth must be used within an AdminAuthProvider");
  return ctx;
}
