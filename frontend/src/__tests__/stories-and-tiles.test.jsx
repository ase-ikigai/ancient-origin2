import fs from "fs";
import path from "path";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as motion from "framer-motion";
import { renderAt, product, CATS } from "@/test-utils/render";
import { ShortStories, STORIES } from "@/components/site/ShortStories";
import { CategoryTiles, usePictures } from "@/components/site/CategoryTiles";
import { DELIVERY } from "@/components/site/Postwoman";
import { pictureOf } from "@/content/categoryPictures";
import Store from "@/pages/Store";

jest.mock("@/lib/api", () => require("@/test-utils/mockApi").apiModule());
jest.mock("framer-motion", () => ({ ...jest.requireActual("framer-motion"), useReducedMotion: jest.fn(() => false) }));
const { server } = require("@/test-utils/mockApi");

const onDisk = (src) => fs.existsSync(path.join(process.cwd(), "public", src));
beforeEach(() => motion.useReducedMotion.mockReturnValue(false));

describe("the short stories", () => {
  test("are all in one row, from the three chapters to the postwoman, each with its picture", () => {
    renderAt(<ShortStories />);
    const row = screen.getByTestId("stories-row");
    expect(within(row).getAllByRole("listitem")).toHaveLength(STORIES.length);
    expect(STORIES.map((s) => s.k)).toEqual(["chapters", "prema", "post", "pottery", "sujani", "drawer", "handwork", "makers"]);
    STORIES.forEach((s) => expect(onDisk(`/stories/${s.k}.jpg`)).toBe(true));
    expect(screen.getByTestId("story-chapters")).toHaveAttribute("href", "/intro");
  });

  test.each([["prema", "meet-prema"], ["pottery", "pottery-scene"], ["sujani", "sujani-scene"], ["drawer", "hero-scene"], ["handwork", "handwork-art"], ["makers", "makers-scene"]])("%s plays in a box over the page, and closes", async (k, shown) => {
    const u = userEvent.setup();
    renderAt(<ShortStories />);
    await u.click(screen.getByTestId(`story-${k}`));
    const box = screen.getByRole("dialog", { name: STORIES.find((s) => s.k === k).title });
    expect(within(box).getByTestId(shown)).toBeInTheDocument();
    await u.click(screen.getByTestId("theatre-close"));
    await waitFor(() => expect(screen.queryByTestId("theatre")).toBeNull());
  });

  test("a scene can be played again; one with its own button for that has only its own", async () => {
    const u = userEvent.setup();
    renderAt(<ShortStories />);
    await u.click(screen.getByTestId("story-drawer"));
    const first = screen.getByTestId("hero-scene");
    await u.click(screen.getByTestId("theatre-again"));
    expect(screen.getByTestId("hero-scene")).not.toBe(first);
    await u.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByTestId("theatre")).toBeNull());
    await u.click(screen.getByTestId("story-prema"));
    expect(screen.getByTestId("prema-again")).toBeInTheDocument();
    expect(screen.queryByTestId("theatre-again")).toBeNull();
  });

  test("Prema's delivery fills the screen, and can be skipped or left to finish", () => {
    jest.useFakeTimers();
    renderAt(<ShortStories />);
    fireEvent.click(screen.getByTestId("story-post"));
    fireEvent.click(screen.getByTestId("delivery-skip"));
    expect(screen.queryByTestId("delivery")).toBeNull();
    fireEvent.click(screen.getByTestId("story-post"));
    act(() => jest.advanceTimersByTime(DELIVERY));
    expect(screen.queryByTestId("delivery")).toBeNull();
    jest.useRealTimers();
  });

  test("with less motion she is simply shown, and nothing offers to play again", () => {
    motion.useReducedMotion.mockReturnValue(true);
    renderAt(<ShortStories />);
    fireEvent.click(screen.getByTestId("story-post"));
    expect(screen.queryByTestId("delivery")).toBeNull();
    expect(within(screen.getByTestId("theatre")).getByTestId("postwoman")).toBeInTheDocument();
    expect(screen.queryByTestId("theatre-again")).toBeNull();
  });
});

describe("the category windows", () => {
  const picture = (id) => screen.getByTestId(`tile-${id}`).querySelector("img")?.getAttribute("src");

  test("every top category opens its shelf and has a picture of its own", async () => {
    server.routes["GET /categories"] = [...CATS,
      { id: "own", name: "Puppets", parent_id: null, position: 4, count: 0 }, { id: "string", name: "String puppets", parent_id: "own", position: 0, count: 1 },
      { id: "bare", name: "Kites", parent_id: null, position: 5, count: 0 }];
    renderAt(<CategoryTiles pieces={[product({ id: "x", category_id: "string", image_url: "" }), product({ id: "y", category_id: "string", image_url: "/api/files/puppet.jpg" })]} />);
    expect(await screen.findByTestId("tile-pottery")).toHaveAttribute("href", "/shop?category=pottery");
    expect(picture("pottery")).toBe("/demo/neel-floral-vase.jpg");
    expect(picture("wood")).toBe("/categories/wood.jpg");
    // One the owner added shows a piece from its shelf, or only its name
    expect(picture("own")).toMatch(/\/api\/files\/puppet\.jpg$/);
    expect(picture("bare")).toBeUndefined();
    expect(screen.getByTestId("tile-bare")).toHaveTextContent("Kites");
    expect(screen.getByTestId("tile-tex")).toHaveTextContent("Handloom/Textiles");
    expect(screen.queryByTestId("tile-sarees")).toBeNull();
    // The photographer and the licence are named
    const credits = screen.getByTestId("photo-credits");
    expect(within(credits).getByText("exfordy")).toHaveAttribute("href", expect.stringContaining("flickr.com"));
    expect(within(credits).getByText("CC BY 2.0")).toHaveAttribute("href", "https://creativecommons.org/licenses/by/2.0/");
  });

  test("the owner's sixteen categories all have a picture that is there", () => {
    const names = ["Wooden handicrafts", "Perfumery and Agarbathi", "Bidriware", "Handloom/Textiles", "Metalcrafts", "Handcrafted Jackets", "Lehengas", "Other Wood handicrafts", "Handicraft Toys", "Channapatna Lacquerware", "Blue Art Pottery", "Home Décor/Linen", "Stone and Marble", "Jewellery", "Leather Works", "Meenakari Arts & Crafts"];
    const pics = names.map((n) => pictureOf(n).src);
    expect(new Set(pics).size).toBe(16);
    pics.forEach((src) => expect(onDisk(src)).toBe(true));
  });

  test("a kind without a picture borrows its heading's, but not one whose photographer must be named", async () => {
    const kind = (id, parent_id, over) => ({ id, name: `Kind ${id}`, parent_id, position: 0, count: 0, ...over });
    server.routes["GET /categories"] = [kind("s", null, { name: "Sarees" }), kind("a", "s"), kind("m", null, { name: "Meenakari" }), kind("b", "m"), kind("o", null, { image_url: "/api/uploads/own.jpg" }), kind("c", "o")];
    let of;
    const Probe = () => { of = usePictures([]); return null; };
    renderAt(<Probe />);
    await waitFor(() => expect(of({ id: "a", name: "Kind a" })).toBe("/demo/banarasi-silk-saree.jpg"));
    expect(of({ id: "b", name: "Kind b" })).toBeUndefined();
    expect(of({ id: "c", name: "Kind c" })).toMatch(/own\.jpg$/);
  });

  test("no credits without credited photographs, and nothing at all without categories", async () => {
    server.routes["GET /categories"] = [CATS.find((c) => c.id === "pottery")];
    const { unmount } = renderAt(<CategoryTiles pieces={[]} />);
    await screen.findByTestId("tile-pottery");
    expect(screen.queryByTestId("photo-credits")).toBeNull();
    unmount();
    server.routes["GET /categories"] = [];
    renderAt(<CategoryTiles pieces={[]} />);
    await waitFor(() => expect(server.calls.length).toBeGreaterThan(0));
    expect(screen.queryByTestId("category-tiles")).toBeNull();
  });
});

test("the home page ends with the stories, then the Godawan film, then the category windows, then the footer", async () => {
  server.routes["GET /categories"] = CATS;
  server.routes["GET /products"] = [];
  renderAt(<Store />, { route: "/store" });
  await screen.findByTestId("category-tiles");
  const order = ["store-hero", "short-stories", "godawan", "category-tiles", "site-footer"].map((id) => screen.getByTestId(id));
  for (let i = 1; i < order.length; i++) expect(order[i - 1].compareDocumentPosition(order[i]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(screen.getByRole("heading", { name: "A tribute to the Godawan" })).toBeInTheDocument();
  expect(screen.getByTitle(/great Indian bustard/)).toHaveAttribute("src", "https://www.youtube-nocookie.com/embed/LrwwRPqEl5Y");
});
