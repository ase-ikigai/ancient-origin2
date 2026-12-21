import { act, render, renderHook, screen, waitFor } from "@testing-library/react";
import { errMsg, fmtDate, getToken, img, inr, setToken } from "@/lib/api";
import { AuthProvider, isReturning, markStorySeen, storySeen, useAuth } from "@/context/AuthContext";
import { CartProvider, useCart } from "@/context/CartContext";
import { WishlistProvider, useWishlist } from "@/context/WishlistContext";
import { categoryLabel, originImage } from "@/constants/origins";

describe("lib/api", () => {
  test("formats money, dates and image addresses", () => {
    expect(inr(185000)).toBe("₹1,85,000");
    expect(inr()).toBe("₹0");
    expect(fmtDate("2026-12-21T10:00:00Z")).toMatch(/2026/);
    expect(img("/api/uploads/a.jpg")).toBe("/api/uploads/a.jpg");
    expect(img("/demo/a.jpg")).toBe("/demo/a.jpg");
    expect(img(undefined)).toBeUndefined();
  });

  test("keeps a remembered token in localStorage and a session one in sessionStorage", () => {
    setToken("a");
    expect(localStorage.getItem("ao_token")).toBe("a");
    setToken("b", false);
    expect(localStorage.getItem("ao_token")).toBeNull();
    expect(getToken()).toBe("b");
    setToken(null);
    expect(getToken()).toBeNull();
  });

  test("turns every kind of failure into a sentence", () => {
    expect(errMsg({ request: {} })).toMatch(/Can't reach the server/);
    expect(errMsg({ response: { data: { detail: "Nope" } } })).toBe("Nope");
    expect(errMsg({ response: { data: { detail: [{ msg: "a" }, { x: 1 }] } } })).toBe('a {"x":1}');
    expect(errMsg({ response: { data: { detail: { msg: "obj" } } } })).toBe("obj");
    expect(errMsg({ response: { data: { detail: { other: 1 } } } })).toBe("[object Object]");
    expect(errMsg({ message: "plain" })).toBe("plain");
    expect(errMsg(null)).toBe("Something went wrong");
  });

  test("adds the session and act-as headers to requests", async () => {
    setToken("tok");
    localStorage.setItem("ao_act_as", "studio");
    window.history.pushState({}, "", "/manufacturer");
    const handler = jest.requireActual("@/lib/api").api.interceptors.request.handlers[0].fulfilled;
    const c = handler({ headers: {} });
    expect(c.headers.Authorization).toBe("Bearer tok");
    expect(c.headers["X-Act-As-Manufacturer"]).toBe("studio");
    window.history.pushState({}, "", "/store");
    setToken(null);
    expect(handler({ headers: {} }).headers).toEqual({});
  });
});

jest.mock("@/lib/api", () => require("@/test-utils/mockApi").apiModule());
const { server } = require("@/test-utils/mockApi");

describe("AuthContext", () => {
  const wrapper = ({ children }) => <AuthProvider>{children}</AuthProvider>;

  test("with no token the visitor is signed out", async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.user).toBe(false));
  });

  test("a stale token is dropped", async () => {
    localStorage.setItem("ao_token", "old");
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.user).toBe(false));
    expect(localStorage.getItem("ao_token")).toBeNull();
  });

  test("every sign-in route stores the token and user", async () => {
    const user = { id: "u", role: "customer", name: "Asha" };
    Object.assign(server.routes, {
      "POST /auth/login": { token: "t1", user },
      "POST /auth/register": { token: "t2", user },
      "POST /portal/setup": { token: "t3", user: { ...user, role: "admin" } },
      "POST /auth/google": { token: "t4", user, created: true },
      "POST /auth/forgot": { ok: true },
      "POST /auth/reset": { token: "t5", user },
    });
    const { result } = renderHook(() => useAuth(), { wrapper });
    await act(async () => { await result.current.login("a@b.co", "pw", undefined, false); });
    expect(sessionStorage.getItem("ao_token")).toBe("t1");
    await act(async () => { await result.current.register("Asha", "a@b.co", "pw"); });
    expect(localStorage.getItem("ao_token")).toBe("t2");
    await act(async () => { expect((await result.current.claimStore("O", "o@b.co", "pw")).role).toBe("admin"); });
    await act(async () => { expect((await result.current.loginWithGoogle("g")).created).toBe(true); });
    await act(async () => { await result.current.requestReset("a@b.co"); });
    await act(async () => { await result.current.resetPassword("tok", "pw"); });
    expect(result.current.user).toEqual(user);
    localStorage.setItem("ao_act_as", "x");
    act(() => result.current.logout());
    expect(result.current.user).toBe(false);
    expect(localStorage.getItem("ao_act_as")).toBeNull();
  });

  test("returning visitors and the story flag", () => {
    expect(isReturning(false)).toBe(false);
    localStorage.setItem("ao_guest", "1");
    expect(isReturning(false)).toBe(true);
    expect(isReturning({ id: 1 })).toBe(true);
    expect(storySeen()).toBe(false);
    markStorySeen();
    expect(storySeen()).toBe(true);
  });
});

describe("CartContext", () => {
  const wrapper = ({ children }) => <CartProvider>{children}</CartProvider>;
  const p = { id: "p1", name: "Vase", price: 1000, sale_price: 800, image_url: "", origin: "Jaipur" };

  test("adds, merges, caps, changes and clears items, and remembers them", () => {
    const { result } = renderHook(() => useCart(), { wrapper });
    act(() => result.current.add(p));
    expect(result.current.open).toBe(true);
    expect(result.current.items[0]).toMatchObject({ price: 800, qty: 1 });
    act(() => result.current.add(p, 25, { open: false }));
    expect(result.current.items[0].qty).toBe(20);
    act(() => result.current.add({ ...p, id: "p2", sale_price: null }, 30));
    expect(result.current.items[1]).toMatchObject({ price: 1000, qty: 20 });
    act(() => result.current.setQty("p2", 50));
    expect(result.current.items[1].qty).toBe(20);
    act(() => result.current.setQty("p1", 2));
    expect(result.current.total).toBe(1600 + 20000);
    expect(result.current.count).toBe(22);
    expect(JSON.parse(localStorage.getItem("ao_cart"))).toHaveLength(2);
    act(() => result.current.setQty("p2", 0));
    expect(result.current.items).toHaveLength(1);
    act(() => result.current.clear());
    expect(result.current.count).toBe(0);
  });
});

describe("WishlistContext", () => {
  const wrapper = ({ children }) => <WishlistProvider>{children}</WishlistProvider>;

  test("toggles pieces and survives a corrupt store", () => {
    localStorage.setItem("ao_wishlist", "{broken");
    const { result } = renderHook(() => useWishlist(), { wrapper });
    expect(result.current.count).toBe(0);
    act(() => result.current.toggle({ id: "p1", name: "Vase", price: 1 }));
    expect(result.current.has("p1")).toBe(true);
    act(() => result.current.toggle({ id: "p1" }));
    expect(result.current.has("p1")).toBe(false);
  });

  test("reads saved pieces back", () => {
    localStorage.setItem("ao_wishlist", JSON.stringify([{ id: "x" }]));
    const { result } = renderHook(() => useWishlist(), { wrapper });
    expect(result.current.has("x")).toBe(true);
  });
});

test("constants describe categories and regions", () => {
  expect(categoryLabel("apparel")).toBe("Heritage apparel");
  expect(categoryLabel("pottery")).toBe("Blue pottery");
  expect(categoryLabel(undefined)).toBe("Sarees");
  expect(originImage(" mysore ")).toMatch(/jpeg$/);
  expect(originImage("Atlantis")).toBeNull();
  expect(originImage(undefined)).toBeNull();
  render(<span>ok</span>);
  expect(screen.getByText("ok")).toBeInTheDocument();
});
