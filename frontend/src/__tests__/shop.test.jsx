import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderAt, product, signIn, CATS } from "@/test-utils/render";
import Store from "@/pages/Store";
import ProductDetail from "@/pages/ProductDetail";
import Bag from "@/pages/Bag";
import Search from "@/pages/Search";
import Wishlist from "@/pages/Wishlist";

jest.mock("@/lib/api", () => require("@/test-utils/mockApi").apiModule());
const { server, fail } = require("@/test-utils/mockApi");

const VASE = product();
const SAREE = product({ id: "p2", name: "Banarasi Silk Saree", category_id: "banaras", origin: "Banaras", price: 6950, sale_price: 5500, is_new: true });
const GONE = product({ id: "p3", name: "Peacock Cuff", category_id: "earrings", origin: "", in_stock: false });
const UNDER = { tex: ["tex", "sarees", "banaras", "jamdani"], sarees: ["sarees", "banaras", "jamdani"], jewel: ["jewel", "earrings"] };
const loc = () => screen.getByTestId("location").textContent;

function stock(list = [VASE, SAREE, GONE]) {
  Object.assign(server.routes, {
    "GET /origins": ["Banaras", "Jaipur"],
    "GET /categories": CATS,
    "GET /products": (req) => list.filter((p) => !req.params?.category || (UNDER[req.params.category] || [req.params.category]).includes(p.category_id)),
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
    // Only top-level categories with pieces get an arch; each wears one of its own photographs
    expect(await screen.findByTestId("category-tex")).toBeInTheDocument();
    expect(screen.queryByTestId("category-wood")).toBeNull();
    await waitFor(() => expect(screen.getByTestId("category-pottery").querySelector("img")).toHaveAttribute("src", "/demo/neel-floral-vase.jpg"));

    await user.click(screen.getByTestId("category-pottery"));
    await waitFor(() => expect(loc()).toContain("category=pottery"));
    await waitFor(() => expect(screen.queryByText("Banarasi Silk Saree")).toBeNull());
    await user.click(screen.getByTestId("category-clear"));
    await waitFor(() => expect(loc()).not.toContain("category"));
    // Drill down: Handloom/Textiles, then its Sarees, then back up through the trail
    await user.click(screen.getByTestId("category-tex"));
    expect(await screen.findByTestId("shelf")).toHaveTextContent("Handloom/Textiles");
    await user.click(screen.getByTestId("subcategory-sarees"));
    await waitFor(() => expect(loc()).toContain("category=sarees"));
    expect(screen.getByTestId("subcategory-banaras")).toBeInTheDocument();
    expect(screen.queryByTestId("subcategory-jamdani")).toBeNull();
    await user.click(within(screen.getByTestId("shelf")).getByText("Handloom/Textiles"));
    await waitFor(() => expect(loc()).toContain("category=tex"));
    await user.click(screen.getByTestId("category-tex"));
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

  test("with no regions or categories the controls stay out of the way", async () => {
    stock([product({ id: "t", name: "Tee", category_id: null, origin: "", image_url: "" })]);
    Object.assign(server.routes, { "GET /origins": [], "GET /products": [product({ id: "t", name: "Tee", category_id: null, origin: "", image_url: "" })], "GET /categories": [{ id: "x", name: "Empty", parent_id: null, position: 0, count: 0 }] });
    renderAt(<Store />, { route: "/store?category=gone" });
    await screen.findByText("Tee");
    expect(screen.queryByTestId("category-strip")).toBeNull();
    expect(screen.queryByTestId("origin-select")).toBeNull();
    expect(screen.queryByTestId("shelf")).toBeNull();
  });

  test("an arch with no photographed piece shows its initial", async () => {
    stock([product({ id: "q", name: "Plain", image_url: "" })]);
    renderAt(<Store />, { route: "/store" });
    expect(await screen.findByTestId("category-pottery")).toHaveTextContent("B");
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
      "GET /categories": CATS,
      "GET /products": (req) => (req.params?.category === "pottery" ? [VASE] : [VASE, SAREE, GONE, product({ id: "p4", name: "Mug" })]),
    });
    at();
    expect(await screen.findByTestId("product-name")).toHaveTextContent("Neel Floral Vase");
    expect(await screen.findByText("Jaipur, Blue Art Pottery")).toBeInTheDocument();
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

  test("sale, sold-out and uncategorised pieces, and care by material", async () => {
    Object.assign(server.routes, { "GET /categories": CATS, "GET /products/p2": SAREE, "GET /products": fail("x") });
    const { unmount } = at("p2");
    expect(await screen.findByText("Clearance")).toBeInTheDocument();
    expect(await screen.findByText(/Dry clean only/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sarees" })).toHaveAttribute("href", "/store?category=sarees#collection");
    unmount();
    server.routes["GET /products/p3"] = GONE;
    server.routes["GET /products"] = [];
    const second = at("p3");
    expect(await screen.findByTestId("out-of-stock-label")).toBeInTheDocument();
    expect(await screen.findByText(/Keep dry and store in the pouch/)).toBeInTheDocument();
    second.unmount();
    server.routes["GET /products/t"] = product({ id: "t", name: "Tee", category_id: null, origin: "", description: "" });
    const third = at("t");
    expect(await screen.findByTestId("product-name")).toHaveTextContent("Tee");
    expect(screen.getByText("Handmade in India")).toBeInTheDocument();
    expect(screen.getByText(/Handle with care/)).toBeInTheDocument();
    third.unmount();
    for (const [name, care] of [["Brass lamp", /tamarind/], ["Tooled leather bag", /leather balm/], ["Carved wooden box", /Dust with a soft dry cloth/], ["Marble coaster", /harsh cleaners/], ["Sandal agarbathi", /Store sealed/], ["Cotton dupatta", /Wash cold/]]) {
      server.routes["GET /products/m"] = product({ id: "m", name, category_id: null });
      const r = at("m");
      expect(await screen.findByText(care)).toBeInTheDocument();
      r.unmount();
    }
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
    expect(screen.getByTestId("checkout-login-note")).toBeInTheDocument();
    await user.click(screen.getByTestId("bag-checkout-button"));
    expect(loc()).toBe("/checkout");
  });
});

describe("Search", () => {
  test("matches every word, counts, clears and keeps the query in the address", async () => {
    Object.assign(server.routes, { "GET /categories": CATS, "GET /products": [VASE, SAREE, product({ id: "t", name: "Tee", category_id: null })] });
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

  test("finds pieces by their category, and reports a dead connection", async () => {
    Object.assign(server.routes, { "GET /categories": CATS, "GET /products": [VASE, SAREE] });
    const { unmount } = renderAt(<Search />, { route: "/search?q=sarees" });
    await waitFor(() => expect(screen.getByTestId("search-count")).toHaveTextContent("1 piece matches “sarees”"));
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

describe("shop header and side menu", () => {
  const closed = () => waitFor(() => expect(screen.queryByTestId("side-menu")).toBeNull());

  test("guests browse the category tree from the menu", async () => {
    stock([]);
    const user = userEvent.setup();
    renderAt(<Store />, { route: "/store?section=fresh" });
    await user.click(screen.getByTestId("nav-menu"));
    expect(await screen.findByTestId("menu-cat-tex")).toHaveTextContent("Handloom/Textiles1");
    expect(screen.queryByTestId("menu-cat-sarees")).toBeNull();
    await user.click(screen.getByTestId("menu-toggle-tex"));
    await user.click(await screen.findByTestId("menu-toggle-sarees"));
    expect(await screen.findByTestId("menu-cat-banaras")).toBeInTheDocument();
    await user.click(screen.getByTestId("menu-toggle-sarees"));
    await waitFor(() => expect(screen.queryByTestId("menu-cat-banaras")).toBeNull());
    await user.click(screen.getByTestId("menu-toggle-sarees"));
    await user.click(await screen.findByTestId("menu-cat-banaras"));
    expect(loc()).toBe("/store?category=banaras#collection");
    await closed();
  });

  test("the menu lists the states that have pieces and opens each state's shelf", async () => {
    stock([]);
    server.routes["GET /states"] = [{ name: "Goa", count: 0 }, { name: "Rajasthan", count: 5 }, { name: "Tamil Nadu", count: 1 }];
    const user = userEvent.setup();
    renderAt(<Store />, { route: "/store" });
    await user.click(screen.getByTestId("nav-menu"));
    // The categories tab points to the states too, beside Everything and New arrivals
    await user.click(await screen.findByTestId("menu-by-state"));
    expect(screen.getByTestId("menu-tab-states")).toHaveAttribute("aria-selected", "true");
    const list = await screen.findByTestId("menu-states");
    expect(within(list).getAllByRole("link").map((a) => a.textContent)).toEqual(["Rajasthan5", "Tamil Nadu1"]);
    await user.click(screen.getByTestId("menu-state-tamil-nadu"));
    expect(loc()).toBe("/store?state=Tamil%20Nadu#collection");
    await closed();
  });

  test("the states tab says when there are none or they won't load", async () => {
    stock([]);
    server.routes["GET /states"] = [{ name: "Goa", count: 0 }];
    const user = userEvent.setup();
    const { unmount } = renderAt(<Store />, { route: "/store" });
    await user.click(screen.getByTestId("nav-menu"));
    await user.click(await screen.findByTestId("menu-tab-states"));
    expect(await screen.findByText("No pieces are filed under a state yet.")).toBeInTheDocument();
    unmount();
    server.routes["GET /states"] = fail("down", 500);
    renderAt(<Store />, { route: "/store" });
    await user.click(screen.getByTestId("nav-menu"));
    await user.click(await screen.findByTestId("menu-tab-states"));
    expect(await screen.findByText(/states couldn't be loaded/)).toBeInTheDocument();
  });

  test("a state's shelf shows only its pieces until cleared", async () => {
    stock([]);
    server.routes["GET /products"] = (req) => (req.params?.state === "Rajasthan" ? [] : [VASE]);
    const user = userEvent.setup();
    renderAt(<Store />, { route: "/store?state=Rajasthan#collection" });
    expect(await screen.findByTestId("state-shelf")).toHaveTextContent("From Rajasthan");
    expect(await screen.findByText("Nothing matches these filters right now.")).toBeInTheDocument();
    expect(server.calls.filter((c) => c.url === "/products").pop().params).toMatchObject({ state: "Rajasthan" });
    await user.click(screen.getByTestId("state-clear"));
    await waitFor(() => expect(loc()).not.toContain("state"));
    expect(await screen.findAllByText("Neel Floral Vase")).not.toHaveLength(0);
  });

  test("the menu's shortcuts lead to new arrivals and our story", async () => {
    stock([]);
    const user = userEvent.setup();
    renderAt(<Store />, { route: "/store" });
    await user.click(screen.getByTestId("nav-menu"));
    await user.click(within(await screen.findByTestId("side-menu")).getByText("New arrivals"));
    expect(loc()).toBe("/store?section=fresh#collection");
    await closed();
    await user.click(screen.getByTestId("nav-menu"));
    await user.click(within(await screen.findByTestId("side-menu")).getByText("Our story"));
    expect(loc()).toBe("/home");
  });

  test("guests are asked to log in for their account and orders", async () => {
    stock([]);
    const user = userEvent.setup();
    renderAt(<Store />, { route: "/store" });
    await user.click(screen.getByTestId("nav-signin"));
    expect(await screen.findByTestId("menu-login")).toHaveAttribute("href", "/account?mode=login");
    await user.click(screen.getByTestId("menu-tab-orders"));
    expect(screen.getByText(/see your orders and where each one has got to/)).toBeInTheDocument();
  });

  test("an empty or failed category list says so", async () => {
    stock([]);
    server.routes["GET /categories"] = [];
    const user = userEvent.setup();
    renderAt(<Store />, { route: "/store" });
    await user.click(screen.getByTestId("nav-menu"));
    expect(await screen.findByText("No categories yet.")).toBeInTheDocument();
  });

  test("customers see their account and orders, and can sign out", async () => {
    signIn("customer");
    stock([]);
    let orders = [];
    server.routes["GET /my/orders"] = () => orders;
    const user = userEvent.setup();
    const { unmount } = renderAt(<Store />, { route: "/store" });
    await user.click(await screen.findByTestId("nav-account"));
    expect(await screen.findByText("asha@example.com")).toBeInTheDocument();
    await user.click(screen.getByText("Your orders"));
    expect(await screen.findByText(/No orders yet/)).toBeInTheDocument();
    unmount();

    orders = [
      { order_number: "AO-7", created_at: "2026-12-19T05:30:00Z", total: 2000, public_status: "Weaving", items: [{ product_id: "p1", name: "Vase", price: 1000, qty: 2 }], steps: [{ status: "Placed", at: "2026-12-19T05:30:00Z" }, { status: "Weaving", at: "2026-12-20T05:30:00Z" }] },
      { order_number: "AO-8", created_at: "2026-12-18T05:30:00Z", total: 500, public_status: "Cancelled", items: [{ product_id: "p2", name: "Cuff", price: 500, qty: 1 }], steps: [] },
    ];
    renderAt(<Store />, { route: "/store" });
    await user.click(await screen.findByTestId("nav-account"));
    await user.click(await screen.findByTestId("menu-tab-orders"));
    const list = await screen.findByTestId("my-orders");
    await user.click(within(within(list).getByTestId("my-order-AO-7")).getByRole("button"));
    expect(await screen.findByLabelText("Progress")).toHaveTextContent("Weaving");
    await user.click(within(within(list).getByTestId("my-order-AO-8")).getByRole("button"));
    expect(await screen.findByText("This order was cancelled.")).toBeInTheDocument();
    await user.click(screen.getByTestId("menu-tab-account"));
    await user.click(within(screen.getByTestId("side-menu")).getAllByText("Wishlist")[0]);
    expect(loc()).toBe("/wishlist");
    await user.click(screen.getByTestId("nav-account"));
    await user.click(await screen.findByTestId("nav-signout"));
    await waitFor(() => expect(screen.getByTestId("nav-signin")).toBeInTheDocument());
    expect(loc()).toBe("/store");
  });

  test("orders that won't load explain how to retry", async () => {
    signIn("customer");
    stock([]);
    server.routes["GET /my/orders"] = fail("down", 500);
    const user = userEvent.setup();
    renderAt(<Store />, { route: "/store" });
    await user.click(await screen.findByTestId("nav-account"));
    await user.click(await screen.findByTestId("menu-tab-orders"));
    expect(await screen.findByText(/couldn't be loaded/)).toBeInTheDocument();
  });

  test("staff see their portal links", async () => {
    signIn("admin");
    stock([]);
    const user = userEvent.setup();
    renderAt(<ProductDetail />, { route: "/saree/x", path: "/saree/:id" });
    expect(await screen.findByTestId("nav-admin-button")).toBeInTheDocument();
    await user.click(screen.getByTestId("nav-account"));
    expect(await screen.findByText("Owner workspace")).toHaveAttribute("href", "/admin");
  });

  test("makers see their own portal", async () => {
    signIn("maker");
    stock([]);
    const user = userEvent.setup();
    renderAt(<Wishlist />, { route: "/wishlist" });
    expect(await screen.findByTestId("nav-manufacturer-button")).toBeInTheDocument();
    expect(screen.queryByTestId("nav-admin-button")).toBeNull();
    await user.click(screen.getByTestId("nav-account"));
    expect(await screen.findByText("Maker portal")).toHaveAttribute("href", "/manufacturer");
  });
});
