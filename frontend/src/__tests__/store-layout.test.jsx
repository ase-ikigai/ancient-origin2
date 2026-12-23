import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderAt, product, CATS } from "@/test-utils/render";
import { BoutiqueHeader } from "@/components/site/BoutiqueHeader";
import { BoutiqueFooter } from "@/components/site/BoutiqueFooter";
import { CategoryBar } from "@/components/site/CategoryBar";
import { Logo } from "@/components/site/Logo";
import Search from "@/pages/Search";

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
    const order = ["nav-menu", "nav-logo", "header-search", "nav-wishlist", "nav-signin", "cart-drawer-toggle", "category-bar"].map((id) => within(header).getByTestId(id));
    for (let i = 1; i < order.length; i++) expect(order[i - 1].compareDocumentPosition(order[i]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByRole("button", { name: "Sign in / Register" })).toBe(screen.getByTestId("nav-signin"));
    expect(screen.getByTestId("nav-store")).toHaveAttribute("aria-current", "page");
    expect(screen.getByTestId("nav-fresh")).not.toHaveAttribute("aria-current");
    expect(screen.queryByText("Hot")).toBeNull();
    // Home, the categories, then these three, in the owner's sequence
    const row = [...screen.getByTestId("category-bar").querySelectorAll("a, button")].map((e) => e.dataset.testid);
    expect(row[0]).toBe("nav-store");
    expect(row.slice(1, -3).every((id) => id.startsWith("bar-cat-"))).toBe(true);
    expect(row.slice(-3)).toEqual(["nav-fresh", "nav-all", "nav-requests"]);
    expect(screen.getByTestId("top-bar")).toHaveTextContent("Handmade across India, delivered worldwide");
    // The menu button is there on computers too, not only on phones
    expect(screen.getByTestId("nav-menu").className).not.toMatch(/hidden/);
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
      ["", "tex", "/shop?category=tex"],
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

  test("the category row follows the server's order and stops before it overflows", async () => {
    server.routes["GET /categories"] = Array.from({ length: 9 }, (_, i) => ({ id: `c${i}`, name: `Cat ${i}`, parent_id: null, position: i, count: 0, rank: i === 8 ? 0 : i + 1 }));
    renderAt(<CategoryBar />);
    const row = await screen.findByRole("navigation", { name: "Categories" });
    expect(within(row).getAllByRole("button").map((b) => b.textContent)).toEqual(["Cat 8", "Cat 0", "Cat 1", "Cat 2", "Cat 3", "Cat 4"]);
    expect(screen.queryByTestId("nav-all")).toBeNull();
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
  expect(await screen.findByTestId("footer-cat-tex")).toHaveAttribute("href", "/shop?category=tex");
  expect(screen.queryByTestId("footer-cat-wood")).toBeNull();
});
