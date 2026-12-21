import axios from "axios";

// Trailing slash removed so "https://api.example.com/" does not produce "//api" URLs
export const BACKEND = (process.env.REACT_APP_BACKEND_URL || "").trim().replace(/\/+$/, "");
export const api = axios.create({ baseURL: `${BACKEND}/api` });

// "Remember me" keeps the token in localStorage; otherwise it lives only until the browser closes
export const getToken = () => localStorage.getItem("ao_token") || sessionStorage.getItem("ao_token");

export function setToken(token, remember = true) {
  localStorage.removeItem("ao_token");
  sessionStorage.removeItem("ao_token");
  if (token) (remember ? localStorage : sessionStorage).setItem("ao_token", token);
}

api.interceptors.request.use((c) => {
  const t = getToken();
  if (t) c.headers.Authorization = `Bearer ${t}`;
  const actAs = localStorage.getItem("ao_act_as");
  if (actAs && window.location.pathname.startsWith("/manufacturer")) c.headers["X-Act-As-Manufacturer"] = actAs;
  return c;
});

export const img = (u) => (u && u.startsWith("/api") ? BACKEND + u : u);
// Where a piece comes from: "Jaipur, Rajasthan", or just one of them, never the same name twice
export const place = (p) => [...new Set([p.origin, p.state].filter(Boolean))].join(", ");

export const inr = (n) => "₹" + Number(n || 0).toLocaleString("en-IN");
export const fmtDate = (s) => new Date(s).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

export function errMsg(e) {
  if (e && !e.response && e.request) return "Can't reach the server. It may be waking up, so please try again in a minute.";
  const d = e?.response?.data?.detail;
  if (!d) return e?.message || "Something went wrong";
  if (typeof d === "string") return d;
  if (Array.isArray(d)) return d.map((x) => x?.msg || JSON.stringify(x)).join(" ");
  return d.msg || String(d);
}
