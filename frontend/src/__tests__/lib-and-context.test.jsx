import { act, render, renderHook, screen, waitFor } from "@testing-library/react";
import { errMsg, fmtDate, getToken, img, inr, place, setToken } from "@/lib/api";
import { AuthProvider, markStorySeen, retryDelay, storySeen, useAuth } from "@/context/AuthContext";
import { CartProvider, useCart } from "@/context/CartContext";
import { WishlistProvider, useWishlist } from "@/context/WishlistContext";
import { buildTree, CategoriesProvider, useCategories } from "@/context/CategoriesContext";

describe("lib/api", () => {
  test("formats money, dates and image addresses", () => {
    expect(inr(185000)).toBe("₹1,85,000");
    expect(inr()).toBe("₹0");
    expect(place({ origin: "Jaipur", state: "Rajasthan" })).toBe("Jaipur, Rajasthan");
    expect(place({ origin: "Kerala", state: "Kerala" })).toBe("Kerala");
    expect(place({ origin: "", state: "Goa" })).toBe("Goa");
    expect(place({})).toBe("");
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
const { server, fail, offline } = require("@/test-utils/mockApi");

describe("AuthContext", () => {
  const wrapper = ({ children }) => <AuthProvider>{children}</AuthProvider>;

  test("with no token the visitor is signed out", async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.user).toBe(false));
  });

  test("a token the server rejects is dropped", async () => {
    localStorage.setItem("ao_token", "old");
    server.routes["GET /auth/me"] = fail("Session expired", 401);
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.user).toBe(false));
    expect(localStorage.getItem("ao_token")).toBeNull();
  });

  test("each visit renews the session where it was kept", async () => {
    const me = { id: "owner", role: "admin", name: "Owner" };
    localStorage.setItem("ao_token", "old");
    Object.assign(server.routes, { "GET /auth/me": me, "POST /auth/refresh": { token: "fresh" } });
    const { result, unmount } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.user).toEqual(me));
    await waitFor(() => expect(localStorage.getItem("ao_token")).toBe("fresh"));
    unmount();
    // A session that ends with the browser stays that way when renewed
    localStorage.clear();
    sessionStorage.setItem("ao_token", "old");
    renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(sessionStorage.getItem("ao_token")).toBe("fresh"));
    expect(localStorage.getItem("ao_token")).toBeNull();
  });

  test("a failed renewal keeps the session it has", async () => {
    localStorage.setItem("ao_token", "old");
    Object.assign(server.routes, { "GET /auth/me": { id: "u", role: "customer" }, "POST /auth/refresh": offline() });
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.user).toEqual({ id: "u", role: "customer" }));
    await waitFor(() => expect(server.calls.some((c) => c.url === "/auth/refresh")).toBe(true));
    expect(localStorage.getItem("ao_token")).toBe("old");
  });

  test("an unreachable server keeps the session and asks again", async () => {
    jest.useFakeTimers();
    try {
      localStorage.setItem("ao_token", "old");
      let n = 0;
      Object.assign(server.routes, { "GET /auth/me": () => (++n < 3 ? (n === 1 ? offline() : fail("Bad gateway", 502)) : { id: "u", role: "admin" }), "POST /auth/refresh": { token: "old" } });
      const { result } = renderHook(() => useAuth(), { wrapper });
      await act(async () => { await Promise.resolve(); });
      expect(result.current.user).toBeNull();
      expect(localStorage.getItem("ao_token")).toBe("old");
      await act(async () => { jest.advanceTimersByTime(retryDelay(0)); });
      await act(async () => { jest.advanceTimersByTime(retryDelay(1)); });
      await waitFor(() => expect(result.current.user).toEqual({ id: "u", role: "admin" }));
      expect(n).toBe(3);
    } finally {
      jest.useRealTimers();
    }
  });

  test("waits longer between each try, up to fifteen seconds", () => {
    expect([0, 1, 2, 3, 9].map(retryDelay)).toEqual([2000, 4000, 8000, 15000, 15000]);
  });

  test("stops asking once the page has gone", async () => {
    localStorage.setItem("ao_token", "old");
    let answer;
    server.routes["GET /auth/me"] = () => new Promise((r) => { answer = r; });
    const { unmount } = renderHook(() => useAuth(), { wrapper });
    unmount();
    await act(async () => { answer({ id: "u", role: "admin" }); });
    expect(server.calls.some((c) => c.url === "/auth/refresh")).toBe(false);
    // and a failure after leaving schedules nothing
    let reject;
    server.routes["GET /auth/me"] = () => new Promise((_, r) => { reject = r; });
    const second = renderHook(() => useAuth(), { wrapper });
    second.unmount();
    await act(async () => { reject(fail("x", 401)); });
    expect(localStorage.getItem("ao_token")).toBe("old");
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

  test("the story flag", () => {
    expect(storySeen()).toBe(false);
    markStorySeen();
    expect(storySeen()).toBe(true);
  });
});

describe("CartContext", () => {
  const wrapper = ({ children }) => <CartProvider>{children}</CartProvider>;
  const p = { id: "p1", name: "Vase", price: 1000, sale_price: 800, image_url: "", origin: "Jaipur" };

  test("adds, merges, caps, changes and removes items, and remembers them", () => {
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
    act(() => result.current.remove(["p1"]));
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

describe("category tree", () => {
  const list = [
    { id: "b", name: "Sarees", parent_id: "a", position: 0, count: 2 },
    { id: "a", name: "Handloom/Textiles", parent_id: null, position: 1, count: 1 },
    { id: "z", name: "Bidriware", parent_id: null, position: 0, count: 0 },
    { id: "c", name: "Pure Zari", parent_id: "b", position: 0, count: 3 },
    { id: "lost", name: "Orphan", parent_id: "gone", position: 2, count: 0 },
  ];

  test("orders siblings, totals branches and gives paths", () => {
    const t = buildTree(list);
    expect(t.roots.map((n) => n.name)).toEqual(["Bidriware", "Handloom/Textiles", "Orphan"]);
    expect(t.byId.a.total).toBe(6);
    expect(t.label("c")).toBe("Handloom/Textiles › Sarees › Pure Zari");
    expect(t.path("nope")).toEqual([]);
    expect(t.subtree("a")).toEqual(["a", "b", "c"]);
    expect(t.subtree("nope")).toEqual([]);
    expect(t.flat.map((n) => `${n.depth}:${n.name}`)).toEqual(["0:Bidriware", "0:Handloom/Textiles", "1:Sarees", "2:Pure Zari", "0:Orphan"]);
  });

  test("the provider loads once and survives a failed load", async () => {
    server.routes["GET /categories"] = list;
    const wrapper = ({ children }) => <CategoriesProvider>{children}</CategoriesProvider>;
    const { result } = renderHook(() => useCategories(), { wrapper });
    expect(result.current.loaded).toBe(false);
    await waitFor(() => expect(result.current.loaded).toBe(true));
    expect(result.current.roots).toHaveLength(3);
    server.routes["GET /categories"] = () => Promise.reject(new Error("down"));
    await act(async () => { await result.current.reload(); });
    expect(result.current.roots).toHaveLength(3);
  });

  test("a failed first load leaves an empty tree", async () => {
    const wrapper = ({ children }) => <CategoriesProvider>{children}</CategoriesProvider>;
    const { result } = renderHook(() => useCategories(), { wrapper });
    await waitFor(() => expect(result.current.loaded).toBe(true));
    expect(result.current.roots).toEqual([]);
    render(<span>ok</span>);
    expect(screen.getByText("ok")).toBeInTheDocument();
  });
});
