import { createContext, useContext, useEffect, useState } from "react";
import { api, getToken, setToken } from "@/lib/api";

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);

  useEffect(() => {
    if (!getToken()) {
      setUser(false);
      return;
    }
    api.get("/auth/me").then((r) => setUser(r.data)).catch(() => {
      setToken(null);
      setUser(false);
    });
  }, []);

  const signedIn = (data, remember = true) => {
    setToken(data.token, remember);
    setUser(data.user);
    return data;
  };

  const login = async (email, password, role, remember = true) => {
    const { data } = await api.post("/auth/login", { email, password, role });
    return signedIn(data, remember).user;
  };

  const register = async (name, email, password) => {
    const { data } = await api.post("/auth/register", { name, email, password });
    return signedIn(data).user;
  };

  // First run only: creates the store's one admin and signs them straight in
  const claimStore = async (name, email, password) => {
    const { data } = await api.post("/portal/setup", { name, email, password });
    return signedIn(data).user;
  };

  // Resolves to { user, created } so callers can send brand-new accounts through the intro
  const loginWithGoogle = async (accessToken) => {
    const { data } = await api.post("/auth/google", { access_token: accessToken });
    return signedIn(data);
  };

  const requestReset = (email) => api.post("/auth/forgot", { email });

  const resetPassword = async (token, password) => {
    const { data } = await api.post("/auth/reset", { token, password });
    return signedIn(data).user;
  };

  const logout = () => {
    setToken(null);
    localStorage.removeItem("ao_act_as");
    setUser(false);
  };

  return <AuthCtx.Provider value={{ user, login, register, claimStore, loginWithGoogle, requestReset, resetPassword, logout }}>{children}</AuthCtx.Provider>;
}

// Anyone who has signed in, or chosen to browse as a guest, skips the intro and lands in the store
export const isReturning = (user) => Boolean(user) || localStorage.getItem("ao_guest") === "1";

// The three-chapter story plays once per device, the first time someone signs in or arrives as a guest
export const storySeen = () => localStorage.getItem("ao_story_seen") === "1";
export const markStorySeen = () => localStorage.setItem("ao_story_seen", "1");

export const useAuth = () => useContext(AuthCtx);
