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
  return c;
});

// Nothing is waited for without end. A request that only reads is given up on after a while and asked
// again, twice at most, as it is when the server can't be reached or is just being replaced. Anything
// that changes something (an order, a message) is never repeated, or it could happen twice.
export const PATIENCE = [6000, 15000, 30000];
const PASSING = [502, 503, 504];

api.interceptors.request.use((c) => {
  if (c.method === "get" && !c.timeout) c.timeout = PATIENCE[0];
  return c;
});

api.interceptors.response.use(undefined, async (e) => {
  const c = e.config;
  const tries = (c?.tries || 0) + 1;
  if (c?.method !== "get" || axios.isCancel(e) || (e.response && !PASSING.includes(e.response.status)) || tries >= PATIENCE.length) throw e;
  await new Promise((ok) => setTimeout(ok, 700 * tries));
  return api.request({ ...c, tries, timeout: PATIENCE[tries] });
});

// The Hot shelf's pictures until the owner's photoshoot are drawn by scripts/hot-pictures, and always say so
export const isSample = (u) => Boolean(u?.startsWith("/hot/"));
export const img = (u) => (u && u.startsWith("/api") ? BACKEND + u : u);
// Where a piece comes from: "Jaipur, Rajasthan", or just one of them, never the same name twice
export const place = (p) => [...new Set([p.origin, p.state].filter(Boolean))].join(", ");

export const inr = (n) => "₹" + Number(n || 0).toLocaleString("en-IN");
// What a piece sells for. The owner can show one before its price is settled; it can be asked for, not bought
export const priceOf = (p) => (p.price ? p.sale_price || p.price : null);
export const priceText = (n) => (n ? inr(n) : "Price on request");
// The request form, already filled in with the piece
export const askFor = (p) => `/special-requests?${new URLSearchParams({ product: p.name, ...(p.category_id && { category: p.category_id }) })}`;
export const fmtDate = (s) => new Date(s).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

export function errMsg(e) {
  if (e && !e.response && e.request) return "Can't reach the server. It may be waking up, so please try again in a minute.";
  const d = e?.response?.data?.detail;
  if (!d) return e?.message || "Something went wrong";
  if (typeof d === "string") return d;
  if (Array.isArray(d)) return d.map((x) => x?.msg || JSON.stringify(x)).join(" ");
  return d.msg || String(d);
}

// How much a sale takes off, as a whole per cent
export const off = (p) => Math.round((1 - p.sale_price / p.price) * 100);
