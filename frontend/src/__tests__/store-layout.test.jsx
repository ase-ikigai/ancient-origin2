import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderAt, product, CATS } from "@/test-utils/render";
import { BoutiqueHeader } from "@/components/site/BoutiqueHeader";
import { BoutiqueFooter } from "@/components/site/BoutiqueFooter";
import { CategoryBar } from "@/components/site/CategoryBar";
import { Logo } from "@/components/site/Logo";
import { SlideRow } from "@/components/site/SlideRow";
import Search from "@/pages/Search";
import Store from "@/pages/Store";

jest.mock("@/lib/api", () => require("@/test-utils/mockApi").apiModule());
const { server } = require("@/test-utils/mockApi");

const loc = () => screen.getByTestId("location").textContent;
const TOWNS = [
  product({ id: "a", name: "Vase", origin: "Jaipur", is_new: true }),
  product({ id: "b", name: "Mug", origin: "Jaipur", is_new: true, image_url: "/demo/neel-mug-set.jpg" }),
  product({ id: "c", name: "Saree", origin: "Banaras", is_new: true, category_id: "banaras" }),
  product({ id: "d", name: "Diya", origin: "Moradabad", category_id: "earrings" }),
];

describe("the header", () => {
  test("has the logo first, with the company's line under its name, then the search, then the shopper's things", async () => {
    server.routes["GET /categories"] = CATS;
    renderAt(<BoutiqueHeader />, { route: "/store" });
    await screen.findByTestId("category-bar");
    const header = screen.getByTestId("site-header");
    expect(screen.getByTestId("tagline")).toHaveTextContent(/^Wear a story, carry a legacy\.$/);
    const order = ["nav-logo", "header-search", "nav-wishlist", "nav-signin", "cart-drawer-toggle", "category-bar"].map((id) => within(header).getByTestId(id));
    for (let i = 1; i < order.length; i++) expect(order[i - 1].compareDocumentPosition(order[i]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByRole("button", { name: "Sign in / Register" })).toBe(screen.getByTestId("nav-signin"));
    expect(screen.getByTestId("nav-store")).toHaveAttribute("aria-current", "page");
    expect(screen.getByTestId("nav-fresh")).not.toHaveAttribute("aria-current");
    expect(screen.getByTestId("top-bar")).toHaveTextContent("Handmade across India, delivered worldwide");
    // Every category is one press away
    await userEvent.click(screen.getByTestId("nav-all"));
    expect(await screen.findByTestId("menu-categories")).toBeInTheDocument();
  });

  test("the small logo in the workspaces leaves the line out", () => {
    renderAt(<Logo compact />);
    expect(screen.queryByTestId("tagline")).toBeNull();
  });

  test("searches for words, within a category, for a category alone, or just opens the search page", async () => {
    server.routes["GET /categories"] = CATS;
    const u = userEvent.setup();
    for (const [words, cat, to] of [
      [" red silk ", "", "/search?q=red+silk"],
      ["red", "tex", "/search?q=red&category=tex"],
      ["", "tex", "/store?category=tex#collection"],
      ["", "", "/search"],
    ]) {
      const { unmount } = renderAt(<BoutiqueHeader />, { route: "/bag" });
      const pick = await screen.findByTestId("header-search-category");
      if (cat) await u.selectOptions(pick, cat);
      if (words) await u.type(screen.getByTestId("header-search-input"), words);
      await u.click(screen.getByTestId("nav-search"));
      expect(loc()).toBe(to);
      // the search page has a box of its own
      expect(screen.queryByTestId("header-search") === null).toBe(to.startsWith("/search"));
      unmount();
    }
  });

  test("the category row starts with those that have pieces and stops before it overflows", async () => {
    server.routes["GET /categories"] = Array.from({ length: 9 }, (_, i) => ({ id: `c${i}`, name: `Cat ${i}`, parent_id: null, position: i, count: i === 8 ? 2 : 0 }));
    renderAt(<CategoryBar />);
    const row = await screen.findByRole("navigation", { name: "Categories" });
    expect(within(row).getAllByRole("button").map((b) => b.textContent)).toEqual(["Cat 8", "Cat 0", "Cat 1", "Cat 2", "Cat 3", "Cat 4"]);
    expect(screen.queryByTestId("nav-all")).toBeNull();
  });
});

describe("the store's rows", () => {
  const stock = (list) => Object.assign(server.routes, { "GET /origins": [], "GET /categories": CATS, "GET /products": list });

  test("new arrivals and towns lead into the collection, with the story after it", async () => {
    stock(TOWNS);
    renderAt(<Store />, { route: "/store" });
    const fresh = await screen.findByTestId("fresh");
    expect(within(fresh).getAllByTestId("saree-card")).toHaveLength(3);
    expect(screen.getAllByTestId("fresh-all")[0]).toHaveAttribute("href", "/store?section=fresh#collection");
    const towns = within(screen.getByTestId("towns")).getAllByRole("link");
    expect(towns.map((t) => t.textContent)).toEqual(["Jaipur2 pieces", "Banaras1 piece", "Moradabad1 piece"]);
    expect(screen.getByTestId("town-jaipur").querySelector("img")).toHaveAttribute("src", "/demo/neel-mug-set.jpg");
    expect(screen.getByTestId("story-band")).toBeInTheDocument();
    // Narrowing the collection leaves just the results
    await userEvent.click(screen.getByTestId("town-jaipur"));
    expect(loc()).toBe("/store?origin=Jaipur#collection");
    for (const id of ["fresh", "towns", "story-band"]) expect(screen.queryByTestId(id)).toBeNull();
  });

  test("rows with too little to fill them stay away", async () => {
    stock(TOWNS.slice(0, 2));
    renderAt(<Store />, { route: "/store" });
    expect(await screen.findByText("Mug")).toBeInTheDocument();
    expect(screen.queryByTestId("fresh")).toBeNull();
    expect(screen.queryByTestId("towns")).toBeNull();
  });

  test("the arrows show only when a row has more than fits, and stop at each end", () => {
    const size = (k, v) => jest.spyOn(HTMLElement.prototype, k, "get").mockReturnValue(v);
    const spies = [size("clientWidth", 400), jest.spyOn(Element.prototype, "scrollWidth", "get").mockReturnValue(1000)];
    try {
      renderAt(<SlideRow title="Things" note="Some" testId="things"><i /></SlideRow>);
      const row = screen.getByTestId("things-row");
      row.scrollBy = jest.fn();
      const [back, more] = [screen.getByLabelText("Back through Things"), screen.getByLabelText("More of Things")];
      expect(back).toBeDisabled();
      fireEvent.click(more);
      expect(row.scrollBy).toHaveBeenLastCalledWith({ left: 320, behavior: "smooth" });
      row.scrollLeft = 600;
      fireEvent.scroll(row);
      expect(more).toBeDisabled();
      fireEvent.click(back);
      expect(row.scrollBy).toHaveBeenLastCalledWith({ left: -320, behavior: "smooth" });
      spies[1].mockReturnValue(400);
      row.scrollLeft = 0;
      act(() => { window.dispatchEvent(new Event("resize")); });
      expect(screen.queryByLabelText("More of Things")).toBeNull();
    } finally {
      spies.forEach((s) => s.mockRestore());
    }
  });
});

test("the search page looks inside the category it was sent, until told to look everywhere", async () => {
  Object.assign(server.routes, { "GET /categories": CATS, "GET /products": TOWNS });
  renderAt(<Search />, { route: "/search?category=tex" });
  await waitFor(() => expect(screen.getByTestId("search-count")).toHaveTextContent("1 piece"));
  expect(screen.getByTestId("search-category")).toHaveTextContent("In Handloom/Textiles");
  await userEvent.type(screen.getByTestId("search-input"), "saree");
  await waitFor(() => expect(loc()).toBe("/search?q=saree&category=tex"));
  await userEvent.click(screen.getByTestId("search-category"));
  await waitFor(() => expect(loc()).toBe("/search?q=saree"));
  expect(screen.queryByTestId("search-category")).toBeNull();
});

test("the footer lists the categories that have pieces", async () => {
  server.routes["GET /categories"] = CATS;
  renderAt(<BoutiqueFooter />);
  expect(await screen.findByTestId("footer-cat-tex")).toHaveAttribute("href", "/store?category=tex#collection");
  expect(screen.queryByTestId("footer-cat-wood")).toBeNull();
});
