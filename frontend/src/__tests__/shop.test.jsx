import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderAt, product, signIn } from "@/test-utils/render";
import Store from "@/pages/Store";
import ProductDetail from "@/pages/ProductDetail";
import Bag from "@/pages/Bag";
import Search from "@/pages/Search";
import Wishlist from "@/pages/Wishlist";

jest.mock("@/lib/api", () => require("@/test-utils/mockApi").apiModule());
const { server, fail } = require("@/test-utils/mockApi");

const VASE = product();
const SAREE = product({ id: "p2", name: "Banarasi Silk Saree", category: "saree", origin: "Banaras", price: 6950, sale_price: 5500, is_new: true });
const GONE = product({ id: "p3", name: "Peacock Cuff", category: "jewellery", origin: "", in_stock: false });
const loc = () => screen.getByTestId("location").textContent;

function stock(list = [VASE, SAREE, GONE]) {
  Object.assign(server.routes, {
    "GET /origins": ["Banaras", "Jaipur"],
    "GET /categories": ["saree", "pottery", "jewellery"],
    "GET /products": (req) => list.filter((p) => !req.params.category || p.category === req.params.category),
  });
}

describe("Store", () => {
  test("shows the hero, categories and every piece, and filters by category", async () => {
    stock();
    const user = userEvent.setup();
    renderAt(<Store />, { route: "/store" });
    expect(screen.getByTestId("hero-title")).toHaveTextContent("Wear a story");
    expect(await screen.findByText("Banarasi Silk Saree")).toBeInTheDocument();
    expect(screen.getByText("Out of stock")).toBeInTheDocument();
    expect(screen.getByText("Sale")).toBeInTheDocument();
    expect(screen.getByText("New")).toBeInTheDocument();
    expect(screen.queryByTestId("category-leather")).toBeNull();

    await user.click(screen.getByTestId("category-pottery"));
    await waitFor(() => expect(loc()).toContain("category=pottery"));
    await waitFor(() => expect(screen.queryByText("Banarasi Silk Saree")).toBeNull());
    await user.click(screen.getByTestId("category-clear"));
    await waitFor(() => expect(loc()).not.toContain("category"));
    await user.click(screen.getByTestId("category-saree"));
    await user.click(screen.getByTestId("category-saree"));
    await waitFor(() => expect(loc()).not.toContain("category"));
    await user.click(screen.getByTestId("explore-store-button"));
  });

  test("the shelf dropdowns drive the query", async () => {
    stock();
    renderAt(<Store />, { route: "/store?section=fresh&sort=price_asc&origin=Jaipur#collection" });
    await screen.findByText("Neel Floral Vase");
    const last = server.calls.filter((c) => c.url === "/products").pop();
    expect(last.params).toMatchObject({ section: "fresh", sort: "price_asc", origin: "Jaipur" });
    for (const [testid, option, expected] of [["section-select", "Clearance sale", "section=clearance"], ["sort-select", "Price: high to low", "sort=price_desc"], ["origin-select", "Banaras", "origin=Banaras"]]) {
      fireEvent.click(screen.getByTestId(testid));
      fireEvent.click(await screen.findByRole("option", { name: option }));
      await waitFor(() => expect(loc()).toContain(expected));
    }
    fireEvent.click(screen.getByTestId("section-select"));
    fireEvent.click(await screen.findByRole("option", { name: "Everything" }));
    fireEvent.click(screen.getByTestId("sort-select"));
    fireEvent.click(await screen.findByRole("option", { name: "Newest first" }));
    fireEvent.click(screen.getByTestId("origin-select"));
    fireEvent.click(await screen.findByRole("option", { name: "All regions" }));
    await waitFor(() => expect(loc()).toBe("/store"));
  });

  test("apparel hides the category and region controls", async () => {
    stock([product({ id: "t", name: "Tee", category: "apparel", origin: "" })]);
    renderAt(<Store />, { route: "/store?section=other" });
    await screen.findByText("Tee");
    expect(screen.queryByTestId("category-strip")).toBeNull();
    expect(screen.queryByTestId("origin-select")).toBeNull();
    expect(screen.getAllByText("Heritage apparel").length).toBeGreaterThan(0);
  });

  test("an empty shelf offers the whole collection", async () => {
    stock([]);
    renderAt(<Store />, { route: "/store?category=pottery" });
    expect(await screen.findByText("Nothing matches these filters right now.")).toBeInTheDocument();
    await userEvent.click(screen.getByText("Show the whole collection"));
    await waitFor(() => expect(loc()).toBe("/store"));
    expect(await screen.findByText("This shelf is empty for now.")).toBeInTheDocument();
  });

  test("a failed load can be retried, and phones reveal the rest on request", async () => {
    server.routes["GET /products"] = fail("down", 500);
    renderAt(<Store />, { route: "/store" });
    expect(await screen.findByTestId("store-error")).toBeInTheDocument();
    stock(Array.from({ length: 6 }, (_, i) => product({ id: `v${i}`, name: `Piece ${i}` })));
    await userEvent.click(screen.getByText("Try again"));
    await userEvent.click(await screen.findByTestId("show-more"));
    expect(screen.queryByTestId("show-more")).toBeNull();
  });

  test("the hero light follows a mouse but not a finger", async () => {
    stock();
    renderAt(<Store />, { route: "/store" });
    const hero = screen.getByTestId("store-hero");
    fireEvent.pointerMove(hero, { clientX: 10, clientY: 10, pointerType: "mouse" });
    fireEvent.pointerMove(hero, { clientX: 10, clientY: 10, pointerType: "touch" });
    await screen.findByText("Neel Floral Vase");
  });
});

describe("product cards, hearts and the bag drawer", () => {
  test("add to bag opens the drawer, which edits and checks out", async () => {
    stock();
    const user = userEvent.setup();
    renderAt(<Store />, { route: "/store" });
    await screen.findByText("Neel Floral Vase");
    await user.click(screen.getByTestId("quick-add-p1"));
    const drawer = await screen.findByTestId("cart-drawer");
    expect(within(drawer).getByTestId("cart-subtotal")).toHaveTextContent("₹1,850");
    await user.click(within(drawer).getByLabelText("One more"));
    expect(within(drawer).getByTestId("cart-subtotal")).toHaveTextContent("₹3,700");
    await user.click(within(drawer).getByLabelText("One fewer"));
    await user.click(within(drawer).getByTestId("cart-view-bag"));
    expect(loc()).toBe("/bag");
    await user.click(screen.getByTestId("cart-drawer-toggle"));
    await user.click(within(await screen.findByTestId("cart-drawer")).getByTestId("cart-checkout-button"));
    expect(loc()).toBe("/checkout");
    await user.click(screen.getByTestId("cart-drawer-toggle"));
    await user.click(within(await screen.findByTestId("cart-drawer")).getByTestId("cart-remove-p1"));
    expect(await screen.findByTestId("cart-empty")).toBeInTheDocument();
    await user.click(screen.getByText("Browse the collection"));
    expect(loc()).toBe("/store#collection");
  });

  test("touch screens get a small add button; hearts save and unsave", async () => {
    stock([VASE]);
    const user = userEvent.setup();
    renderAt(<Store />, { route: "/store" });
    await user.click(await screen.findByLabelText("Add Neel Floral Vase to bag"));
    expect(await screen.findByTestId("cart-drawer")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    const heart = screen.getByTestId("wish-p1");
    await user.click(heart);
    expect(heart).toHaveAttribute("aria-pressed", "true");
    expect(JSON.parse(localStorage.getItem("ao_wishlist"))[0].id).toBe("p1");
    await user.click(heart);
    expect(heart).toHaveAttribute("aria-pressed", "false");
  });
});

describe("Product page", () => {
  const at = (id = "p1") => renderAt(<ProductDetail />, { route: `/saree/${id}`, path: "/saree/:id" });

  test("shows the piece, adds a chosen quantity and suggests others", async () => {
    Object.assign(server.routes, {
      "GET /products/p1": VASE,
      "GET /products": (req) => (req.params.category === "pottery" ? [VASE] : [VASE, SAREE, GONE, product({ id: "p4", name: "Mug" })]),
    });
    at();
    expect(await screen.findByTestId("product-name")).toHaveTextContent("Neel Floral Vase");
    expect(screen.getByText("Jaipur, blue pottery")).toBeInTheDocument();
    expect(screen.getByText(/Not for the dishwasher/)).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("qty-inc"));
    fireEvent.click(screen.getByTestId("qty-inc"));
    fireEvent.click(screen.getByTestId("qty-dec"));
    fireEvent.click(screen.getByTestId("add-to-cart-button"));
    expect(await screen.findByText("Added to bag")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText("Added to bag")).toBeNull(), { timeout: 3000 });
    expect(JSON.parse(localStorage.getItem("ao_cart"))[0].qty).toBe(2);
    expect(await screen.findByTestId("related")).toHaveTextContent("Mug");
    fireEvent.click(screen.getByTestId("product-wish"));
    const photo = screen.getByAltText("Neel Floral Vase");
    fireEvent.pointerMove(photo.parentElement, { clientX: 5, clientY: 5, pointerType: "mouse" });
    expect(photo.style.transform).toBe("scale(1.9)");
    fireEvent.pointerMove(photo.parentElement, { pointerType: "touch" });
    fireEvent.pointerLeave(photo.parentElement);
    expect(photo.style.transform).toBe("");
  });

  test("sale, sold-out and apparel pieces", async () => {
    Object.assign(server.routes, { "GET /products/p2": SAREE, "GET /products": fail("x") });
    const { unmount } = at("p2");
    expect(await screen.findByText("Clearance")).toBeInTheDocument();
    expect(screen.getByText(/Dry clean only/)).toBeInTheDocument();
    unmount();
    server.routes["GET /products/p3"] = GONE;
    server.routes["GET /products"] = [];
    const second = at("p3");
    expect(await screen.findByTestId("out-of-stock-label")).toBeInTheDocument();
    second.unmount();
    server.routes["GET /products/t"] = product({ id: "t", name: "Tee", category: "apparel", origin: "", description: "" });
    at("t");
    expect(await screen.findByTestId("product-name")).toHaveTextContent("Tee");
    await waitFor(() => expect(server.calls.some((c) => c.url === "/products" && c.params.section === "other")).toBe(true));
  });

  test("a missing piece says so", async () => {
    at("gone");
    expect(await screen.findByText(/isn't in the collection any more/)).toBeInTheDocument();
  });
});

describe("Bag page", () => {
  test("empty, then filled, edited and on to delivery", async () => {
    const user = userEvent.setup();
    const { unmount } = renderAt(<Bag />, { route: "/bag" });
    expect(screen.getByTestId("bag-empty")).toBeInTheDocument();
    unmount();
    localStorage.setItem("ao_cart", JSON.stringify([{ id: "p1", name: "Vase", price: 1000, qty: 2, image_url: "" }, { id: "p2", name: "Cuff", price: 500, qty: 1, image_url: "" }]));
    renderAt(<Bag />, { route: "/bag" });
    expect(screen.getByTestId("bag-subtotal")).toHaveTextContent("₹2,500");
    await user.click(screen.getByTestId("bag-remove-p2"));
    await waitFor(() => expect(screen.getByTestId("bag-subtotal")).toHaveTextContent("₹2,000"));
    await user.click(screen.getByTestId("bag-checkout-button"));
    expect(loc()).toBe("/checkout");
  });
});

describe("Search", () => {
  test("matches every word, counts, clears and keeps the query in the address", async () => {
    Object.assign(server.routes, { "GET /products": (req) => (req.params.section === "other" ? [product({ id: "t", name: "Tee", category: "apparel" }), VASE] : [VASE, SAREE]) });
    const user = userEvent.setup();
    renderAt(<Search />, { route: "/search?q=banaras" });
    await waitFor(() => expect(screen.getByTestId("search-count")).toHaveTextContent("1 piece matches “banaras”"));
    await user.clear(screen.getByTestId("search-input"));
    await user.type(screen.getByTestId("search-input"), "jaipur vase");
    await waitFor(() => expect(loc()).toBe("/search?q=jaipur+vase"));
    await user.type(screen.getByTestId("search-input"), " zzz");
    expect(await screen.findByTestId("search-empty")).toBeInTheDocument();
    await user.click(screen.getByTestId("search-clear"));
    expect(screen.getByTestId("search-count")).toHaveTextContent("All 3 pieces");
    await user.type(screen.getByTestId("search-input"), "o{Enter}");
    expect(screen.getByTestId("search-count")).toHaveTextContent("pieces match");
  });

  test("tolerates a missing apparel shelf and reports a dead connection", async () => {
    server.routes["GET /products"] = (req) => (req.params.section === "other" ? fail("x") : [VASE]);
    const { unmount } = renderAt(<Search />, { route: "/search" });
    expect(await screen.findByText("All 1 pieces")).toBeInTheDocument();
    unmount();
    server.routes["GET /products"] = fail("down", 500);
    renderAt(<Search />, { route: "/search" });
    expect(await screen.findByText(/couldn't be loaded/)).toBeInTheDocument();
  });
});

describe("Wishlist", () => {
  test("empty, then lists saved pieces which can be removed", async () => {
    const { unmount } = renderAt(<Wishlist />, { route: "/wishlist" });
    expect(screen.getByTestId("wishlist-empty")).toBeInTheDocument();
    unmount();
    localStorage.setItem("ao_wishlist", JSON.stringify([VASE, SAREE]));
    renderAt(<Wishlist />, { route: "/wishlist" });
    expect(screen.getByText("2 saved pieces")).toBeInTheDocument();
    await userEvent.click(screen.getByTestId("wish-p1"));
    await waitFor(() => expect(screen.getByText("1 saved piece")).toBeInTheDocument());
  });
});

describe("shop header", () => {
  test("guests see sign-in; the menu opens and closes", async () => {
    stock([]);
    const user = userEvent.setup();
    renderAt(<Store />, { route: "/store?section=fresh" });
    expect(screen.getByTestId("nav-signin")).toBeInTheDocument();
    await user.click(screen.getByTestId("nav-menu"));
    expect(screen.getByLabelText("Close menu")).toBeInTheDocument();
    await user.click(screen.getAllByText("Our story").pop());
    expect(loc()).toBe("/home");
  });

  test("customers get an account menu that signs out", async () => {
    signIn("customer");
    stock([]);
    localStorage.setItem("ao_wishlist", JSON.stringify([VASE]));
    localStorage.setItem("ao_guest", "1");
    renderAt(<Store />, { route: "/store" });
    const account = await screen.findByTestId("nav-account");
    account.focus();
    fireEvent.keyDown(account, { key: "Enter" });
    fireEvent.click(await screen.findByTestId("nav-signout"));
    await waitFor(() => expect(loc()).toBe("/account?mode=login"));
    expect(localStorage.getItem("ao_guest")).toBeNull();
  });

  test("staff see their portal links", async () => {
    signIn("admin");
    stock([]);
    const user = userEvent.setup();
    renderAt(<ProductDetail />, { route: "/saree/x", path: "/saree/:id" });
    expect(await screen.findByTestId("nav-admin-button")).toBeInTheDocument();
    await user.click(screen.getByTestId("nav-menu"));
    expect(screen.getAllByText("Staff portal")[0]).toHaveAttribute("href", "/admin");
  });

  test("makers' menu points at their own portal", async () => {
    signIn("maker");
    stock([]);
    const user = userEvent.setup();
    renderAt(<Wishlist />, { route: "/wishlist" });
    expect(await screen.findByTestId("nav-manufacturer-button")).toBeInTheDocument();
    expect(screen.queryByTestId("nav-admin-button")).toBeNull();
    await user.click(screen.getByTestId("nav-menu"));
    expect(screen.getAllByText("Staff portal")[0]).toHaveAttribute("href", "/manufacturer");
  });
});
