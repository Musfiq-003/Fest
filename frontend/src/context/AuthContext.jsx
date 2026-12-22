import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiGet, apiPost } from "../api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [bootstrap, setBootstrap] = useState({
    loading: true,
    user: null,
    is_manager: false,
    is_participant: false,
    footer_segments: [[], []],
    footer_sponsors: [],
  });
  const [flash, setFlash] = useState(null);

  const refreshBootstrap = useCallback(async () => {
    try {
      const data = await apiGet("/api/bootstrap/");
      setBootstrap({
        loading: false,
        user: data.user || null,
        is_manager: Boolean(data.is_manager),
        is_participant: Boolean(data.is_participant),
        footer_segments: data.footer_segments || [[], []],
        footer_sponsors: data.footer_sponsors || [],
      });
    } catch {
      setBootstrap((prev) => ({ ...prev, loading: false }));
    }
  }, []);

  useEffect(() => {
    refreshBootstrap();
  }, [refreshBootstrap]);

  const showFlash = useCallback((text, level = "ok") => {
    setFlash({ text, level, id: Date.now() });
  }, []);

  const clearFlash = useCallback(() => setFlash(null), []);

  const logout = useCallback(async () => {
    await apiPost("/api/auth/logout/", {});
    await refreshBootstrap();
    showFlash("You have been signed out.", "ok");
  }, [refreshBootstrap, showFlash]);

  return (
    <AuthContext.Provider
      value={{
        ...bootstrap,
        flash,
        showFlash,
        clearFlash,
        refreshBootstrap,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
