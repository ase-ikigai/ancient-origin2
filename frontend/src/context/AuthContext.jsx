import { createContext, useContext, useEffect, useState } from "react";
import { api, getToken, setToken } from "@/lib/api";
import { asked, CHAT_KEY, forget, LOOK, RESUME, turn } from "@/lib/notices";

const AuthCtx = createContext(null);

// How long to wait before asking again when the server can't be reached: short at first, then
// every 15 seconds, for as long as it takes (it restarts for a minute or so on every deploy).
export const retryDelay = (attempt) => Math.min(2000 * 2 ** attempt, 15000);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);

  // Signed in once on a device means signed in there until signing out. The saved session is only
  // dropped when the server says it's no good (401); a deploy, a timeout or a lost connection just
  // means asking again a little later. Each visit renews the session for another six months.
  useEffect(() => {
    if (!getToken()) {
      setUser(false);
      return;
    }
    let timer;
    let gone = false;
    const check = (attempt) =>
      api.get("/auth/me").then((r) => {
        if (gone) return;
        setUser(r.data);
        const remembered = Boolean(localStorage.getItem("ao_token"));
        api.post("/auth/refresh").then((x) => setToken(x.data.token, remembered)).catch(() => {});
      }).catch((e) => {
        if (gone) return;
        if (e?.response?.status === 401) {
          forget();
          setToken(null);
          setUser(false);
        } else {
          timer = setTimeout(() => check(attempt + 1), retryDelay(attempt));
        }
      });
    check(0);
    return () => {
      gone = true;
      clearTimeout(timer);
    };
  }, []);

  const signedIn = (data, remember = true) => {
    const { chat_ids } = asked();
    forget();
    setToken(data.token, remember);
    setUser(data.user);
    // Their own chat comes back, with one they began as a guest under the same email address
    const mine = turn.now;
    api.post("/support/mine", { chat_ids }).then((r) => {
      if (mine !== turn.now) return;
      if (r.data.chat_id && !localStorage.getItem(CHAT_KEY)) localStorage.setItem(CHAT_KEY, r.data.chat_id);
      window.dispatchEvent(new CustomEvent(RESUME));
      window.dispatchEvent(new CustomEvent(LOOK));
    }).catch(() => {});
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
    forget();
    setToken(null);
    setUser(false);
  };

  return <AuthCtx.Provider value={{ user, login, register, claimStore, loginWithGoogle, requestReset, resetPassword, logout }}>{children}</AuthCtx.Provider>;
}

// The three-chapter story plays once per device, the first time someone opens the site
export const storySeen = () => localStorage.getItem("ao_story_seen") === "1";
export const markStorySeen = () => localStorage.setItem("ao_story_seen", "1");

export const useAuth = () => useContext(AuthCtx);
