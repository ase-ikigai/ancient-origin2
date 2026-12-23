import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderAt, product, signIn, CATS, USERS } from "@/test-utils/render";
import Store from "@/pages/Store";
import Shop from "@/pages/Shop";
import { BrandProvider } from "@/context/BrandContext";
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

describe("the shop, category by category", () => {
  const piece = (id, name, category_id) => product({ id, name, category_id });
  const ALL = [piece("a", "Vase", "pottery"), piece("b", "Jhumkas", "earrings"), piece("c", "Banaras saree", "banaras"), piece("d", "Mug", "pottery"), piece("i", "Second Banaras", "banaras"), piece("e", "Stray", null), piece("f", "Plain saree", "sarees"), piece("g", "Stole", "tex"), piece("h", "Jamdani saree", "jamdani")];
  const names = (within_) => within(within_).getAllByTestId("saree-card").map((c) => within(c).getByRole("img").alt);

  test("everything is under its category, then its sub-category, in the menu's order", async () => {
    stock(ALL);
    renderAt(<Shop />, { route: "/shop" });
    const tex = await screen.findByTestId("shelf-tex");
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent).slice(0, 4)).toEqual(["Handloom/Textiles", "Jewellery", "Blue Art Pottery", "More from the shop"]);
    expect(within(within(tex).getByRole("heading", { level: 2 })).getByRole("link")).toHaveAttribute("href", "/shop?category=tex");
    expect(tex).toHaveTextContent("5 pieces");
    // Its sub-categories, each a link, and what is filed in the category itself last
    expect(within(tex).getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual(["Sarees", "More in Handloom/Textiles"]);
    const sarees = screen.getByTestId("kind-of-sarees");
    expect(within(within(sarees).getByRole("heading")).getByRole("link")).toHaveAttribute("href", "/shop?category=sarees");
    expect(names(sarees)).toEqual(["Plain saree", "Banaras saree", "Second Banaras", "Jamdani saree"]);
    expect(names(screen.getByTestId("kind-of-more-tex"))).toEqual(["Stole"]);
    // One piece in a sub-category, a category with no sub-categories, one with nothing, and a piece under none
    expect(screen.getByTestId("shelf-jewel")).toHaveTextContent("1 piece");
    expect(names(screen.getByTestId("kind-of-earrings"))).toEqual(["Jhumkas"]);
    const pottery = screen.getByTestId("shelf-pottery");
    expect(names(pottery)).toEqual(["Vase", "Mug"]);
    expect(within(pottery).queryAllByRole("heading", { level: 3 })).toEqual([]);
    expect(screen.queryByTestId("shelf-wood")).toBeNull();
    expect(names(screen.getByTestId("shelf-more"))).toEqual(["Stray"]);
    // The server isn't asked for an order it doesn't know
    expect(server.calls.filter((c) => c.url === "/products").map((c) => c.params.sort)).toEqual(["newest"]);
    expect(screen.queryByTestId("product-grid")).toBeNull();
  });

  test("a category's own page is set out by what is in it, and the last level simply lists its pieces", async () => {
    stock(ALL);
    const { unmount } = renderAt(<Shop />, { route: "/shop?category=sarees" });
    expect(await screen.findByTestId("kind-of-banaras")).toBeInTheDocument();
    expect(within(screen.getByTestId("arranged")).getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual(["Banaras", "Jamdani", "More in Sarees"]);
    unmount();
    renderAt(<Shop />, { route: "/shop?category=banaras" });
    await waitFor(() => expect(names(screen.getByTestId("arranged"))).toEqual(["Banaras saree", "Second Banaras"]));
    expect(screen.queryByTestId("kept")).toBeNull();
  });

  test("by state: every state from A to Z, its pieces under the menu's headings, and those under none last", async () => {
    const from = { a: "Rajasthan", b: "Rajasthan", c: "Uttar Pradesh", d: "Rajasthan", e: "Rajasthan", h: "Bihar" };
    stock(ALL.map((p) => ({ ...p, state: from[p.id] })));
    const user = userEvent.setup();
    const { unmount } = renderAt(<Shop />, { route: "/shop?sort=state" });
    const raj = await screen.findByTestId("shelf-Rajasthan");
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent).slice(0, 4)).toEqual(["Bihar", "Rajasthan", "Uttar Pradesh", "Under no state yet"]);
    expect(raj).toHaveTextContent("4 pieces");
    expect(within(within(raj).getByRole("heading", { level: 2 })).getByRole("link")).toHaveAttribute("href", "/shop?state=Rajasthan");
    const heads = within(raj).getAllByRole("heading", { level: 3 });
    expect(heads.map((h) => h.textContent)).toEqual(["Jewellery", "Blue Art Pottery"]);
    expect(within(heads[1]).getByRole("link")).toHaveAttribute("href", "/shop?state=Rajasthan&category=pottery");
    expect([...names(raj)].sort()).toEqual(["Jhumkas", "Mug", "Stray", "Vase"]); // even the one under no category
    const none = screen.getByTestId("shelf-no-state");
    expect([...names(none)].sort()).toEqual(["Plain saree", "Second Banaras", "Stole"]);
    expect(within(none).getAllByRole("heading", { level: 3 })[0]).toHaveTextContent("Handloom/Textiles");
    // The states in a row lead to each one's page
    await user.click(within(screen.getByTestId("state-pills")).getByText("Uttar Pradesh"));
    expect(loc()).toBe("/shop?state=Uttar%20Pradesh");
    expect(server.calls.filter((c) => c.url === "/products")[0].params.sort).toBe("newest");
    unmount();
    // Inside one category the states need no headings of their own
    renderAt(<Shop />, { route: "/shop?category=sarees&sort=state" });
    const bihar = await screen.findByTestId("shelf-Bihar");
    expect(names(bihar)).toEqual(["Jamdani saree"]);
    expect(within(bihar).queryAllByRole("heading", { level: 3 })).toEqual([]);
    expect(within(within(bihar).getByRole("heading", { level: 2 })).getByRole("link")).toHaveAttribute("href", "/shop?state=Bihar&category=sarees");
  });

  test("another order is one plain list, each piece naming its whole category, and a shelf since taken away opens everything", async () => {
    stock(ALL);
    const { unmount } = renderAt(<Shop />, { route: "/shop?sort=price_asc" });
    expect(await screen.findByText("Banaras saree")).toBeInTheDocument();
    expect(screen.queryByTestId("arranged")).toBeNull();
    expect(names(screen.getByTestId("product-grid"))).toHaveLength(9);
    unmount();
    renderAt(<Shop />, { route: "/shop?section=hot" });
    expect(await screen.findByTestId("shelf-tex")).toBeInTheDocument();
    expect(screen.getByTestId("shop-title")).toHaveTextContent("Everything in the shop");
    expect(server.calls.filter((c) => c.url === "/products").pop().params.section).toBe("all");
    expect(screen.getByTestId("shop-page")).not.toHaveTextContent(/\bhot\b/i);
  });
});

describe("the home page", () => {
  const BEST = product({ id: "b1", name: "Best vase", is_best: true });
  const DEAL = product({ id: "d1", name: "Deal cuff", is_deal: true });

  test("has the theme, best-sellers and special deals, and nothing else", async () => {
    stock([VASE, BEST, DEAL]);
    renderAt(<Store />, { route: "/store" });
    expect(screen.getByTestId("hero-title")).toHaveTextContent("Wear a story");
    expect(within(screen.getByTestId("store-hero")).getByRole("img", { name: /Rajasthani craftsman in a pagadi painting a Jaipur blue pottery vase/ })).toBeInTheDocument();
    expect(within(await screen.findByTestId("home-best")).getAllByTestId("saree-card")).toHaveLength(1);
    expect(within(screen.getByTestId("home-deals")).getByText("Deal cuff")).toBeInTheDocument();
    // An item that isn't ticked is only in the shop
    expect(screen.queryByText("Neel Floral Vase")).toBeNull();
    expect(screen.queryByTestId("home-best-all")).toBeNull();
    await userEvent.click(screen.getByTestId("explore-store-button"));
    expect(loc()).toBe("/shop");
  });

  test("shows two rows of each at most, with a link to the rest", async () => {
    stock(Array.from({ length: 9 }, (_, i) => product({ id: `b${i}`, name: `Best ${i}`, is_best: true })));
    renderAt(<Store />, { route: "/store" });
    expect(within(await screen.findByTestId("home-best")).getAllByTestId("saree-card")).toHaveLength(8);
    expect(screen.getByTestId("home-best-all")).toHaveAttribute("href", "/shop?section=best");
    expect(screen.queryByTestId("home-deals")).toBeNull();
  });

  test("tells an admin, and only an admin, when nothing is ticked yet", async () => {
    stock();
    const { unmount } = renderAt(<Store />, { route: "/store" });
    await waitFor(() => expect(server.calls.some((c) => c.url === "/products")).toBe(true));
    expect(screen.queryByTestId("home-hint")).toBeNull();
    unmount();
    signIn("admin");
    renderAt(<Store />, { route: "/store" });
    expect(await screen.findByTestId("home-hint")).toHaveTextContent("nothing is ticked for the home page yet");
  });

  test("a failed load says so, and older addresses open the shop page", async () => {
    server.routes["GET /products"] = fail("down", 500);
    const { unmount } = renderAt(<Store />, { route: "/store" });
    expect(await screen.findByTestId("store-error")).toBeInTheDocument();
    unmount();
    renderAt(<Store />, { route: "/store?category=pottery#collection", path: "/store" });
    await waitFor(() => expect(loc()).toBe("/shop?category=pottery"));
  });
});

describe("the shop page", () => {
  const heading = () => screen.getByTestId("shop-title");

  test("is named for what's on it, starts at the top, and drills down through the categories", async () => {
    stock();
    const user = userEvent.setup();
    renderAt(<Shop />, { route: "/shop" });
    expect(heading()).toHaveTextContent("Everything in the shop");
    expect(screen.queryByTestId("store-hero")).toBeNull();
    expect(await screen.findByText("Banarasi Silk Saree")).toBeInTheDocument();
    expect(screen.getAllByText("Sold out")).toHaveLength(2); // its badge and its button
    expect(screen.getByTestId("percent-off")).toBeInTheDocument();
    expect(screen.getByText("New")).toBeInTheDocument();
    // Only categories with pieces are offered
    expect(await screen.findByTestId("subcategory-tex")).toBeInTheDocument();
    expect(screen.queryByTestId("subcategory-wood")).toBeNull();
    const scrolled = jest.spyOn(window, "scrollTo").mockImplementation(() => {});
    await user.click(screen.getByTestId("subcategory-tex"));
    await waitFor(() => expect(heading()).toHaveTextContent("Handloom/Textiles"));
    expect(scrolled).toHaveBeenCalledWith(0, 0);
    scrolled.mockRestore();
    await user.click(screen.getByTestId("subcategory-sarees"));
    await waitFor(() => expect(loc()).toBe("/shop?category=sarees"));
    expect(heading()).toHaveTextContent("Sarees");
    // On a category's own page every kind has a window, even one with nothing in it yet
    expect(screen.getByTestId("subcategory-jamdani")).toHaveAttribute("href", "/shop?category=jamdani");
    await user.click(screen.getByTestId("subcategory-banaras"));
    await waitFor(() => expect(loc()).toBe("/shop?category=banaras"));
    // The last level has its neighbours as tabs, with its own lit
    expect(screen.getByTestId("kind-banaras")).toHaveAttribute("aria-current", "page");
    expect(screen.getByTestId("kind-jamdani")).not.toHaveAttribute("aria-current");
    await user.click(screen.getByTestId("kind-jamdani"));
    await waitFor(() => expect(heading()).toHaveTextContent("Jamdani"));
    await user.click(within(screen.getByTestId("shelf")).getByText("Handloom/Textiles"));
    await waitFor(() => expect(loc()).toBe("/shop?category=tex"));
    await user.click(screen.getByTestId("category-clear"));
    await waitFor(() => expect(loc()).toBe("/shop"));
  });

  test("a card's photograph fills its square edge to edge, and never zooms", async () => {
    stock([VASE]);
    renderAt(<Shop />, { route: "/shop" });
    const photo = await screen.findByAltText("Neel Floral Vase");
    expect(photo).toHaveClass("aspect-square", "w-full", "object-cover");
    expect(photo.className).not.toMatch(/scale/);
  });

  test("a card shows what is true of the item: badges, what's off, and the owner's delivery line", async () => {
    stock([product({ id: "a", name: "Lamp", price: 1000, sale_price: 780, is_new: true, is_best: true, highlights: ["Plastic free", "Handmade", "Ready to gift"] }), product({ id: "b", name: "Bowl", price: 500, in_stock: false, is_new: false, origin: "", state: "" })]);
    server.routes["GET /brand"] = { shipping_note: "Free shipping over ₹899" };
    renderAt(<BrandProvider><Shop /></BrandProvider>, { route: "/shop" });
    const lamp = (await screen.findByTestId("saree-card-link-a")).closest("article");
    expect(within(lamp).getByText("Best-seller")).toBeInTheDocument();
    expect(within(lamp).getByText("New")).toBeInTheDocument();
    // Its messages, place and category are for its own page
    expect(lamp).not.toHaveTextContent(/Plastic free|Jaipur|Rajasthan/);
    expect(within(lamp).getByTestId("saree-card-price")).toHaveTextContent("₹1,000₹78022% off");
    expect(await within(lamp).findByTestId("shipping-note")).toHaveTextContent("Free shipping over ₹899");
    const bowl = screen.getByTestId("saree-card-link-b").closest("article");
    expect(within(bowl).getAllByText("Sold out")).toHaveLength(2);
    expect(within(bowl).getByTestId("quick-add-b")).toBeDisabled();
    expect(within(bowl).queryByTestId("percent-off")).toBeNull();
  });

  test("the dropdowns drive the query", async () => {
    stock();
    renderAt(<Shop />, { route: "/shop?section=fresh&sort=price_asc&origin=Jaipur" });
    await screen.findByText("Neel Floral Vase");
    expect(heading()).toHaveTextContent("New arrivals");
    const last = server.calls.filter((c) => c.url === "/products").pop();
    expect(last.params).toMatchObject({ section: "fresh", sort: "price_asc", origin: "Jaipur" });
    for (const [testid, option, expected] of [["section-select", "Clearance sale", "section=clearance"], ["sort-select", "Price: high to low", "sort=price_desc"], ["origin-select", "Banaras", "origin=Banaras"]]) {
      fireEvent.click(screen.getByTestId(testid));
      fireEvent.click(await screen.findByRole("option", { name: option }));
      await waitFor(() => expect(loc()).toContain(expected));
    }
    fireEvent.click(screen.getByTestId("section-select"));
    fireEvent.click(await screen.findByRole("option", { name: "Everything" }));
    await waitFor(() => expect(heading()).toHaveTextContent("From Banaras"));
    fireEvent.click(screen.getByTestId("sort-select"));
    fireEvent.click(await screen.findByRole("option", { name: "By category" }));
    fireEvent.click(screen.getByTestId("origin-select"));
    fireEvent.click(await screen.findByRole("option", { name: "All regions" }));
    await waitFor(() => expect(loc()).toBe("/shop"));
  });

  test("with no regions or categories the controls stay out of the way", async () => {
    Object.assign(server.routes, { "GET /origins": [], "GET /products": [product({ id: "t", name: "Tee", category_id: null, origin: "", image_url: "" })], "GET /categories": [{ id: "x", name: "Empty", parent_id: null, position: 0, count: 0 }] });
    renderAt(<Shop />, { route: "/shop?category=gone" });
    expect((await screen.findAllByText("Tee")).length).toBeGreaterThan(0);
    expect(screen.queryByTestId("origin-select")).toBeNull();
    expect(screen.queryByTestId("shelf")).toBeNull();
  });

  test("an empty shelf offers everything, and a failed load can be retried", async () => {
    stock([]);
    const { unmount } = renderAt(<Shop />, { route: "/shop?category=pottery" });
    expect(await screen.findByTestId("request-piece")).toBeInTheDocument();
    await userEvent.click(screen.getByText("Show everything"));
    await waitFor(() => expect(loc()).toBe("/shop"));
    expect(await screen.findByText("This shelf is empty for now.")).toBeInTheDocument();
    expect(screen.queryByText("Show everything")).toBeNull();
    unmount();
    server.routes["GET /products"] = fail("down", 500);
    renderAt(<Shop />, { route: "/shop" });
    expect(await screen.findByTestId("store-error")).toBeInTheDocument();
    stock([VASE]);
    await userEvent.click(screen.getByText("Try again"));
    expect(await screen.findByText("Neel Floral Vase")).toBeInTheDocument();
  });

  test("a slower answer for the shelf before is ignored", async () => {
    stock();
    let late;
    server.routes["GET /products"] = (req) => (req.params.category ? [VASE] : new Promise((ok) => { late = ok; }));
    renderAt(<Shop />, { route: "/shop" });
    await userEvent.click(await screen.findByTestId("subcategory-pottery"));
    expect(await screen.findByText("Neel Floral Vase")).toBeInTheDocument();
    await act(async () => { late([SAREE]); });
    expect(screen.queryByText("Banarasi Silk Saree")).toBeNull();
  });
});

describe("product cards, hearts and the bag drawer", () => {
  test("add to bag opens the drawer, which edits and checks out", async () => {
    stock();
    const user = userEvent.setup();
    renderAt(<Shop />, { route: "/shop" });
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
    expect(loc()).toBe("/shop");
  });

  test("every card has an add button, on touch screens too; hearts save and unsave", async () => {
    stock([VASE]);
    const user = userEvent.setup();
    renderAt(<Shop />, { route: "/shop" });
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
    // Pointing at or touching the photograph leaves it as it is
    const photo = screen.getByTestId("gallery-main");
    fireEvent.pointerMove(photo.parentElement, { clientX: 5, clientY: 5, pointerType: "mouse" });
    expect(photo.style.transform).toBe("");
    expect(photo.className).toContain("object-contain");
    expect(screen.queryByLabelText("Next photo")).toBeNull();
  });

  test("several photos can be stepped through or picked, and the description keeps its headings", async () => {
    Object.assign(server.routes, { "GET /categories": CATS, "GET /products": [], "GET /products/p1": product({ images: ["/a.jpg", "/b.jpg", "/c.jpg"], description: "# Story\n## Size\n- **10 cm** tall" }) });
    const { unmount } = at();
    const main = await screen.findByTestId("gallery-main");
    expect(main).toHaveAttribute("src", "/a.jpg");
    fireEvent.click(screen.getByLabelText("Previous photo"));
    expect(main).toHaveAttribute("src", "/c.jpg");
    fireEvent.click(screen.getByLabelText("Next photo"));
    expect(main).toHaveAttribute("src", "/a.jpg");
    fireEvent.click(screen.getByTestId("gallery-thumb-1"));
    expect(main).toHaveAttribute("alt", "Neel Floral Vase, photo 2 of 3");
    expect(screen.getByTestId("gallery-thumb-1")).toHaveAttribute("aria-current", "true");
    const words = within(screen.getByTestId("product-description"));
    expect(words.getByRole("heading", { name: "Story" })).toBeInTheDocument();
    expect(words.getByText("10 cm").tagName).toBe("STRONG");
    unmount();
    server.routes["GET /products/p1"] = product({ image_url: "", in_stock: false });
    at();
    expect(await screen.findByTestId("no-photo")).toBeInTheDocument();
  });

  test("its video comes after the photographs, and its messages sit under the button", async () => {
    Object.assign(server.routes, { "GET /categories": CATS, "GET /products": [], "GET /brand": { shipping_note: "Free shipping" }, "GET /products/p1": product({ images: ["/a.jpg"], video_url: "/api/uploads/v.mp4", highlights: ["Plastic free", "Handmade"] }) });
    const { unmount } = renderAt(<BrandProvider><ProductDetail /></BrandProvider>, { route: "/saree/p1", path: "/saree/:id" });
    expect(await screen.findByTestId("gallery-main")).toHaveAttribute("alt", "Neel Floral Vase");
    fireEvent.click(screen.getByRole("button", { name: "Play the video" }));
    const video = screen.getByTestId("gallery-video");
    expect(video.getAttribute("src")).toMatch(/\/api\/uploads\/v\.mp4$/);
    expect(video).toHaveAttribute("poster", "/a.jpg");
    expect(video).toHaveAttribute("controls");
    expect(within(screen.getByTestId("product-highlights")).getAllByRole("listitem").map((l) => l.textContent.trim())).toEqual(["Plastic free", "Handmade"]);
    expect(await screen.findByTestId("shipping-note")).toHaveTextContent("Free shipping");
    unmount();
    // With no photograph yet, the video stands alone
    server.routes["GET /products/p1"] = product({ images: [], image_url: "", video_url: "/api/uploads/v.mp4" });
    at();
    expect(await screen.findByTestId("gallery-video")).not.toHaveAttribute("poster");
    expect(screen.queryByTestId("gallery-thumb-0")).toBeNull();
  });

  test("sale, sold-out and uncategorised pieces, and care by material", async () => {
    Object.assign(server.routes, { "GET /categories": CATS, "GET /products/p2": SAREE, "GET /products": fail("x") });
    const { unmount } = at("p2");
    expect(await screen.findByTestId("percent-off")).toHaveTextContent(/^\d+% off$/);
    expect(await screen.findByText(/Dry clean only/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sarees" })).toHaveAttribute("href", "/shop?category=sarees");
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
    expect(screen.getByTestId("product-care")).toHaveTextContent(/^Handle with care and keep away from damp\.$/);
    expect(screen.getByText(/Handle with care/)).toBeInTheDocument();
    third.unmount();
    for (const [name, care] of [["Brass lamp", /tamarind/], ["Tooled leather bag", /leather balm/], ["Carved wooden box", /Dust with a soft dry cloth/], ["Marble coaster", /harsh cleaners/], ["Sandal agarbathi", /Store sealed/], ["Cotton dupatta", /Wash cold/], ["Meenakari-style steel thali", /coloured part/], ["Sequin-embroidered georgette", /wipe only the mark/], ["White cotton saree", /Wash cold/], ["Printed crêpe saree", /Dry clean only/]]) {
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
    // At one, the minus becomes a bin that takes the piece out
    const less = () => within(screen.getByTestId("bag-item-p1")).getByTestId("qty-dec");
    await user.click(less());
    expect(screen.getByTestId("bag-subtotal")).toHaveTextContent("₹1,000");
    expect(less()).toHaveAccessibleName("Take Vase out of the bag");
    expect(less()).toBeEnabled();
    expect(screen.getByTestId("checkout-guest-note")).toHaveTextContent("You don't need an account to order.");
    await user.click(screen.getByTestId("bag-checkout-button"));
    expect(loc()).toBe("/checkout");
  });

  test("the last piece can be taken out with the bin", async () => {
    localStorage.setItem("ao_cart", JSON.stringify([{ id: "p1", name: "Vase", price: 1000, qty: 1, image_url: "" }]));
    renderAt(<Bag />, { route: "/bag" });
    await userEvent.click(screen.getByTestId("qty-dec"));
    expect(await screen.findByTestId("bag-empty")).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem("ao_cart"))).toEqual([]);
  });

  test("a piece's own page says how many are in the bag, and takes them out", async () => {
    localStorage.setItem("ao_cart", JSON.stringify([{ id: "p1", name: "Vase", price: 1000, qty: 3, image_url: "" }]));
    Object.assign(server.routes, { "GET /products/p1": VASE, "GET /products": [] });
    renderAt(<ProductDetail />, { route: "/saree/p1", path: "/saree/:id" });
    expect(await screen.findByTestId("in-bag")).toHaveTextContent("3 in your bag");
    await userEvent.click(screen.getByTestId("in-bag-remove"));
    expect(screen.queryByTestId("in-bag")).toBeNull();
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

describe("a shelf with nothing to buy", () => {
  const SENT = "We have sent your request/clarification to the support team. They will get back to you soon.";
  const WORDS = "This product is either not available or sold out. Want to place a request?";

  test("takes a request from a guest, with how to reach them", async () => {
    stock();
    server.routes["POST /requests"] = fail("Your request couldn't be sent just now.", 503);
    const user = userEvent.setup();
    renderAt(<Shop />, { route: "/shop?category=wood" });
    expect(await screen.findByText(WORDS)).toBeInTheDocument();
    expect(screen.queryByTestId("store-empty")).toBeNull();
    await user.click(screen.getByTestId("request-open"));
    await user.type(screen.getByLabelText("Name the item"), "A carved elephant");
    // The shelf they're on is chosen already
    expect(screen.getByLabelText("Wooden handicrafts")).toBeChecked();
    const many = screen.getByLabelText("How many");
    for (const [n, says] of [["10", "More than 10 is"], ["11", "This is a bulk order."]]) {
      await user.clear(many);
      await user.type(many, n);
      expect(screen.getByTestId("request-bulk")).toHaveTextContent(says);
    }
    await user.type(screen.getByLabelText("Anything else (optional)"), "Trunk raised");
    // Neither can be left out
    expect(screen.getByLabelText("Mobile number")).toBeInvalid();
    expect(screen.getByLabelText("Email address")).toBeInvalid();
    await user.type(screen.getByLabelText("Mobile number"), "call me");
    expect(screen.getByLabelText("Mobile number")).toBeInvalid();
    await user.clear(screen.getByLabelText("Mobile number"));
    await user.type(screen.getByLabelText("Mobile number"), "98765 43210");
    await user.type(screen.getByLabelText("Email address"), "ravi@example.com");
    expect(screen.getByLabelText("Mobile number")).toBeValid();
    await user.click(screen.getByTestId("request-send"));
    // What they wrote is kept when it can't be sent
    expect(await screen.findByTestId("request-problem")).toHaveTextContent("couldn't be sent");
    expect(screen.getByTestId("request-product")).toHaveValue("A carved elephant");
    server.routes["POST /requests"] = { ok: true, id: "r1", message: SENT };
    await user.click(screen.getByTestId("request-send"));
    expect(await screen.findByTestId("request-sent")).toHaveTextContent(SENT);
    expect(screen.getByTestId("request-sent")).toHaveTextContent("on this device");
    expect(JSON.parse(localStorage.getItem("ao_requests"))).toEqual(["r1"]);
    expect(server.calls.filter((c) => c.url === "/requests").pop().body).toMatchObject({ kind: "item", needed_by: null, budget: null, photos: [], product: "A carved elephant", quantity: 11, category: "wood", custom: "Trunk raised", state: "", email: "ravi@example.com", phone: "98765 43210" });
  });

  test("fills in the email address of someone signed in", async () => {
    signIn("customer");
    stock([]);
    server.routes["POST /requests"] = { ok: true, id: "r1", message: SENT };
    const user = userEvent.setup();
    renderAt(<Shop />, { route: "/shop?state=Goa" });
    await user.click(await screen.findByTestId("request-open"));
    expect(await screen.findByText(/in your notifications/)).toBeInTheDocument();
    await user.type(screen.getByTestId("request-product"), "Tiles");
    expect(screen.getByLabelText("Email address")).toHaveValue(USERS.customer.email);
    await user.type(screen.getByLabelText("Mobile number"), "98765 43210");
    // Nothing is chosen for them, so it has to be before it can go
    expect(screen.getByLabelText("Something else")).toBeInvalid();
    await user.click(screen.getByLabelText("Something else"));
    await user.click(screen.getByTestId("request-send"));
    await screen.findByTestId("request-sent");
    expect(localStorage.getItem("ao_requests")).toBeNull();
    expect(server.calls.filter((c) => c.url === "/requests").pop().body).toMatchObject({ product: "Tiles", quantity: 1, category: "", custom: "", state: "Goa", email: USERS.customer.email, phone: "98765 43210" });
  });

  test("a shelf inside a category can be asked for by name", async () => {
    stock([]);
    const user = userEvent.setup();
    renderAt(<Shop />, { route: "/shop?category=banaras" });
    await user.click(await screen.findByTestId("request-open"));
    expect(screen.getByLabelText("Which kind of Handloom/Textiles?")).toHaveDisplayValue("Sarees › Banaras");
    // The list has said what it is, so it needn't be named
    await user.type(screen.getByLabelText("Mobile number"), "98765 43210");
    await user.type(screen.getByLabelText("Email address"), "ravi@example.com");
    server.routes["POST /requests"] = { ok: true, id: "r1", message: SENT };
    await user.click(screen.getByTestId("request-send"));
    await user.click(await screen.findByTestId("request-again"));
    expect(server.calls.filter((c) => c.url === "/requests").pop().body).toMatchObject({ product: "Banaras", category: "banaras" });
    // How to reach them needn't be typed twice
    expect(screen.getByLabelText("Mobile number")).toHaveValue("98765 43210");
    expect(screen.getByLabelText("Email address")).toHaveValue("ravi@example.com");
    // Something rarer than the list has to be named
    await user.selectOptions(screen.getByTestId("request-item"), "Not sure, or not in this list");
    expect(screen.getByLabelText("Name the item")).toBeRequired();
  });

  test("offers it above pieces that are all sold out, but not beside one that can be bought", async () => {
    stock();
    const { unmount } = renderAt(<Shop />, { route: "/shop?category=earrings" });
    expect(await screen.findByText(WORDS)).toBeInTheDocument();
    expect(screen.getAllByText("Peacock Cuff")).not.toHaveLength(0);
    unmount();
    renderAt(<Shop />, { route: "/shop?category=pottery" });
    expect(await screen.findAllByText("Neel Floral Vase")).not.toHaveLength(0);
    expect(screen.queryByText(WORDS)).toBeNull();
  });

  test("a filter that hides everything isn't mistaken for an empty category", async () => {
    stock([]);
    renderAt(<Shop />, { route: "/shop?category=pottery&section=fresh" });
    expect(await screen.findByText("Nothing matches these filters right now.")).toBeInTheDocument();
    expect(screen.queryByText(WORDS)).toBeNull();
  });
});

describe("shop header and side menu", () => {
  const closed = () => waitFor(() => expect(screen.queryByTestId("side-menu")).toBeNull());

  test("guests browse the category tree from the menu", async () => {
    stock([]);
    const user = userEvent.setup();
    renderAt(<Shop />, { route: "/shop?section=fresh" });
    await user.click(screen.getByTestId("nav-menu"));
    expect(await screen.findByTestId("menu-cat-tex")).toHaveTextContent("Handloom/Textiles1");
    expect(screen.queryByTestId("menu-cat-sarees")).toBeNull();
    await user.click(screen.getByTestId("menu-toggle-tex"));
    await user.click(await screen.findByTestId("menu-toggle-sarees"));
    // Heading, sub heading and what's under it each have a look of their own
    const looks = ["tex", "sarees", "banaras"].map((id) => screen.getByTestId(`menu-cat-${id}`).className);
    expect(looks[0]).toMatch(/font-bold/);
    expect(looks[1]).toMatch(/font-semibold/);
    expect(looks[2]).toMatch(/text-ao-muted/);
    await user.click(screen.getByTestId("menu-toggle-sarees"));
    await waitFor(() => expect(screen.queryByTestId("menu-cat-banaras")).toBeNull());
    await user.click(screen.getByTestId("menu-toggle-sarees"));
    await user.click(await screen.findByTestId("menu-cat-banaras"));
    expect(loc()).toBe("/shop?category=banaras");
    await closed();
  });

  test("the menu lists every state, with how many pieces it has, and opens each state's shelf", async () => {
    stock([]);
    server.routes["GET /states"] = [{ name: "Goa", count: 0 }, { name: "Rajasthan", count: 5 }, { name: "Tamil Nadu", count: 1 }];
    const user = userEvent.setup();
    renderAt(<Store />, { route: "/store" });
    await user.click(screen.getByTestId("nav-menu"));
    // The categories tab points to the states too, beside Everything and New arrivals
    await user.click(await screen.findByTestId("menu-by-state"));
    expect(screen.getByTestId("menu-tab-states")).toHaveAttribute("aria-selected", "true");
    const list = await screen.findByTestId("menu-states");
    expect(within(list).getAllByRole("link").map((a) => a.textContent)).toEqual(["Goa", "Rajasthan5", "Tamil Nadu1"]);
    await user.click(screen.getByTestId("menu-state-tamil-nadu"));
    expect(loc()).toBe("/shop?state=Tamil%20Nadu");
    await closed();
  });

  test("the states tab says when there are none or they won't load", async () => {
    stock([]);
    server.routes["GET /states"] = [];
    const user = userEvent.setup();
    const { unmount } = renderAt(<Store />, { route: "/store" });
    await user.click(screen.getByTestId("nav-menu"));
    await user.click(await screen.findByTestId("menu-tab-states"));
    expect(await screen.findByText("No states yet.")).toBeInTheDocument();
    unmount();
    server.routes["GET /states"] = fail("down", 500);
    renderAt(<Store />, { route: "/store" });
    await user.click(screen.getByTestId("nav-menu"));
    await user.click(await screen.findByTestId("menu-tab-states"));
    expect(await screen.findByText(/states couldn't be loaded/)).toBeInTheDocument();
  });

  test("the states tab leads to the whole shop by state", async () => {
    stock([VASE]);
    server.routes["GET /states"] = [{ id: "r", name: "Rajasthan", count: 1 }];
    const user = userEvent.setup();
    renderAt(<Store />, { route: "/store" });
    await user.click(screen.getByTestId("nav-menu"));
    await user.click(await screen.findByTestId("menu-tab-states"));
    await user.click(await screen.findByTestId("menu-all-states"));
    expect(loc()).toBe("/shop?sort=state");
  });

  test("a state's shelf shows only its pieces until cleared", async () => {
    stock([]);
    server.routes["GET /products"] = (req) => (req.params?.state === "Rajasthan" ? [] : [VASE]);
    const user = userEvent.setup();
    renderAt(<Shop />, { route: "/shop?state=Rajasthan" });
    expect(await screen.findByTestId("state-shelf")).toHaveTextContent("Crafts of Rajasthan");
    expect(screen.getByTestId("shop-title")).toHaveTextContent("Crafts of Rajasthan");
    expect(await screen.findByTestId("request-piece")).toBeInTheDocument();
    expect(server.calls.filter((c) => c.url === "/products").pop().params).toMatchObject({ state: "Rajasthan" });
    await user.click(screen.getByTestId("state-clear"));
    await waitFor(() => expect(loc()).not.toContain("state"));
    expect(await screen.findAllByText("Neel Floral Vase")).not.toHaveLength(0);
  });

  test("the menu's shortcuts lead to new arrivals and our story", async () => {
    stock([]);
    const user = userEvent.setup();
    renderAt(<Shop />, { route: "/shop" });
    await user.click(screen.getByTestId("nav-menu"));
    await user.click(within(await screen.findByTestId("side-menu")).getByText("New arrivals"));
    expect(loc()).toBe("/shop?section=fresh");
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
      { order_number: "AO-7", created_at: "2026-12-19T05:30:00Z", total: 2000, public_status: "Out for delivery", tracking_number: "DT 123", items: [{ product_id: "p1", name: "Vase", price: 1000, qty: 2 }], steps: [{ status: "Order placed", at: "2026-12-19T05:30:00Z" }, { status: "Out for delivery", at: "2026-12-20T05:30:00Z" }] },
      { order_number: "AO-8", created_at: "2026-12-18T05:30:00Z", total: 500, public_status: "Cancelled", items: [{ product_id: "p2", name: "Cuff", price: 500, qty: 1 }], steps: [] },
    ];
    renderAt(<Store />, { route: "/store" });
    await user.click(await screen.findByTestId("nav-account"));
    await user.click(await screen.findByTestId("menu-tab-orders"));
    const list = await screen.findByTestId("my-orders");
    await user.click(within(within(list).getByTestId("my-order-AO-7")).getByRole("button"));
    expect(within(await screen.findByLabelText("Progress")).getAllByRole("listitem")).toHaveLength(6);
    expect(within(screen.getByTestId("order-step-5")).getByTestId("tracking-number")).toHaveTextContent("DT 123");
    expect(screen.getByTestId("order-step-5")).toHaveAttribute("aria-current", "step");
    // The pipe is full as far as the order has come
    expect(screen.getAllByTestId("pipe-filled")).toHaveLength(4);
    expect(screen.getAllByTestId("pipe-empty")).toHaveLength(1);
    // Finished orders wait under Old orders until asked for
    expect(within(list).queryByTestId("my-order-AO-8")).toBeNull();
    expect(screen.getByTestId("old-orders")).toHaveTextContent("Old orders 1");
    await user.click(screen.getByTestId("old-orders"));
    await user.click(within(within(screen.getByTestId("old-orders-list")).getByTestId("my-order-AO-8")).getByRole("button"));
    expect(await screen.findByText("This order was cancelled.")).toBeInTheDocument();
    await user.click(screen.getByTestId("menu-tab-account"));
    await user.click(within(screen.getByTestId("side-menu")).getAllByText("Wishlist")[0]);
    expect(loc()).toBe("/wishlist");
    await user.click(screen.getByTestId("nav-account"));
    await user.click(await screen.findByTestId("nav-signout"));
    await waitFor(() => expect(screen.getByTestId("nav-signin")).toBeInTheDocument());
    expect(loc()).toBe("/store");
  });

  test("with every order delivered, the list says so and keeps them under Old orders", async () => {
    signIn("customer");
    stock([]);
    server.routes["GET /my/orders"] = [{ order_number: "AO-9", created_at: "2026-12-01T05:30:00Z", total: 500, public_status: "Delivered", items: [{ product_id: "p1", name: "Vase", price: 500, qty: 1 }], steps: [], reviewed: [] }];
    const user = userEvent.setup();
    renderAt(<Store />, { route: "/store" });
    await user.click(await screen.findByTestId("nav-account"));
    await user.click(await screen.findByTestId("menu-tab-orders"));
    expect(await screen.findByText("Nothing on its way right now.")).toBeInTheDocument();
    expect(screen.queryByTestId("my-order-AO-9")).toBeNull();
    await user.click(screen.getByTestId("old-orders"));
    expect(screen.getByTestId("my-order-AO-9")).toBeInTheDocument();
    await user.click(within(screen.getByTestId("my-order-AO-9")).getByRole("button"));
    expect(screen.getByTestId("review-AO-9-p1")).toHaveTextContent("Review Vase");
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

});

test("what customers gave an item is beside its price, once somebody has reviewed it", async () => {
  const reviewed = product({ id: "r", name: "Lamp", rating: { average: 4.5, count: 2 } });
  Object.assign(server.routes, { "GET /categories": CATS, "GET /products": [reviewed, product({ id: "one", rating: { average: 5, count: 1 } }), product({ id: "none", image_url: "", images: [] })], "GET /products/r": reviewed, "GET /reviews": [] });
  const { unmount } = renderAt(<Shop />, { route: "/shop" });
  const card = async (id) => within((await screen.findByTestId(`saree-card-link-${id}`)).closest("article"));
  expect((await card("r")).getByTestId("rating")).toHaveTextContent("4.5 out of 5 (2 reviews)");
  expect((await card("one")).getByTestId("rating")).toHaveTextContent("5.0 out of 5 (1 review)");
  expect((await card("none")).queryByTestId("rating")).toBeNull();
  expect((await card("none")).getByTestId("no-photo")).toHaveTextContent("Photo coming soon");
  unmount();
  renderAt(<ProductDetail />, { route: "/saree/r", path: "/saree/:id" });
  expect(await screen.findAllByTestId("rating")).not.toHaveLength(0);
});

test("the kinds' windows name whoever took their photographs", async () => {
  Object.assign(server.routes, { "GET /categories": [{ id: "hand", name: "Handicrafts", parent_id: null, position: 0, count: 0 }, { id: "toys", name: "Toys and games", parent_id: "hand", position: 0, count: 0 }], "GET /products": [], "GET /origins": [] });
  renderAt(<Shop />, { route: "/shop?category=hand" });
  expect(await screen.findByTestId("photo-credits")).toHaveTextContent("Toys and games: Adityamadhav83, CC BY-SA 3.0");
});
