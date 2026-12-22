import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { renderAt } from "@/test-utils/render";
import { BrandProvider } from "@/context/BrandContext";
import { MODES, ModeProvider, useMode } from "@/context/ModeContext";
import { Backdrop } from "@/components/site/Backdrop";
import { ART, TOYS_AT, TREES } from "@/components/site/LookArt";
import { blockPrint, CRAFT_COLOURS, crackle, handTable, MIRROR_CELLS, mirrorwork, seeded, snow, sprinkles, SPRINKLES, TABLE_CELLS } from "@/components/site/looks";
import { TOOLS } from "@/components/site/handTools";
import { BURSTS, diwaliScene, diwaliSrc } from "@/components/site/diwali";
import { TOYS, toySrc } from "@/components/site/toys";
import { SANTA_SRC, SANTA_SVG } from "@/components/site/santa";
import Store from "@/pages/Store";

jest.mock("@/lib/api", () => require("@/test-utils/mockApi").apiModule());
const { server } = require("@/test-utils/mockApi");

const at = (search) => window.history.replaceState(null, "", `/store${search}`);
afterEach(() => {
  at("");
  delete document.documentElement.dataset.mode;
});

const Themed = ({ children }) => <BrandProvider><ModeProvider>{children}</ModeProvider></BrandProvider>;
const wear = (theme) => localStorage.setItem("ao_brand", JSON.stringify({ theme }));

function Show() {
  const { mode } = useMode();
  return <output data-testid="mode">{mode}</output>;
}

describe("the shop's theme", () => {
  test("the seven themes are default, Christmas, festive, fun, handicrafts, block print and hand work, and none loads a typeface of its own", () => {
    expect(MODES.map((m) => m.k)).toEqual(["default", "christmas", "festive", "fun", "handicrafts", "blockprint", "handwork"]);
    render(<Themed><Show /></Themed>);
    expect(document.head.querySelectorAll("link[id^=ao-font-]")).toHaveLength(0);
  });

  test("everyone sees the one the owner chose, whatever a link or an old choice on this device says", async () => {
    localStorage.setItem("ao-mode", "fun");
    at("?look=christmas");
    server.routes["GET /brand"] = { theme: "festive" };
    render(<Themed><Show /></Themed>);
    expect(screen.getByTestId("mode")).toHaveTextContent("default");
    await waitFor(() => expect(screen.getByTestId("mode")).toHaveTextContent("festive"));
    expect(document.documentElement.dataset.mode).toBe("festive");
  });

  test("a theme that no longer exists falls back to the default", () => {
    wear("spooky");
    render(<Themed><Show /></Themed>);
    expect(screen.getByTestId("mode")).toHaveTextContent("default");
  });
});

describe("each look's backdrop", () => {
  const show = (mode) => {
    wear(mode);
    return render(<Themed><Backdrop /></Themed>);
  };

  test("Christmas: snow in three depths and a row of fir trees", () => {
    show("christmas");
    expect(screen.getByTestId("backdrop")).toHaveAttribute("data-look", "christmas");
    const snowLayers = screen.getAllByTestId("art-snow");
    expect(snowLayers).toHaveLength(3);
    expect(snowLayers[0].style.getPropertyValue("--fall")).toBe("900px");
    expect(snowLayers[0].style.getPropertyValue("--drift")).toBe("300px");
    expect(screen.getByTestId("art-trees").querySelectorAll("rect")).toHaveLength(TREES.length);
  });

  test("Festive: the Diwali night by the river", () => {
    show("festive");
    expect(screen.getByTestId("art-diwali").getAttribute("src")).toMatch(/^data:image\/svg\+xml,/);
  });

  test("Fun: sprinkles, with toys and jewellery floating at the edges", () => {
    show("fun");
    expect(screen.getByTestId("art-sprinkles")).toHaveClass("ao-tile");
    for (const t of TOYS_AT) {
      const el = screen.getByTestId(`art-toy-${t.name}`);
      expect(el).toHaveClass("ao-toy");
      expect(el.style.getPropertyValue("--r")).toBe(`${t.r}deg`);
    }
  });

  test("Block Print: block-printed butis and kantha stitches", () => {
    show("blockprint");
    expect(screen.getByTestId("art-blockprint")).toHaveClass("ao-tile");
  });

  test("Hand Work: the tools of the trade about the table", () => {
    show("handwork");
    expect(screen.getByTestId("art-handtable")).toHaveClass("ao-tile");
  });

  test("Handicrafts: a light scatter of mirrors, flowers and patches", () => {
    show("handicrafts");
    expect(screen.getByTestId("art-mirrorwork")).toHaveClass("ao-tile");
  });

  test("every look has its art", () => {
    expect(Object.keys(ART)).toEqual(MODES.map((m) => m.k));
  });
});

describe("drawing the art", () => {
  test("the same seed always gives the same picture", () => {
    const a = seeded(3);
    const b = seeded(3);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
    expect(crackle()).toBe(crackle());
    expect(crackle().match(/<path/g)).toHaveLength(16);
  });

  test("block printing lays butis in staggered rows across two kantha stitch lines", () => {
    const tileSvg = blockPrint();
    expect(tileSvg.match(/stroke-dasharray="6 5"/g)).toHaveLength(2);
    expect(tileSvg.match(/<path d="M0 -9/g)).toHaveLength(8);
    expect(tileSvg.match(/<g transform/g)).toHaveLength(8);
  });

  test("the hand work table has one tool to a cell, and every tool is on it", () => {
    const tileSvg = handTable();
    expect(handTable()).toBe(tileSvg);
    expect(tileSvg.match(/<g transform="translate[^>]*rotate[^>]*scale/g)).toHaveLength(TABLE_CELLS ** 2);
    for (const tool of Object.values(TOOLS)) expect(tileSvg).toContain(tool);
  });

  test("mirror work scatters every kind of motif in the craft colours, and leaves room", () => {
    const tileSvg = mirrorwork();
    expect(mirrorwork()).toBe(tileSvg);
    const motifs = tileSvg.match(/<g transform/g).length;
    expect(motifs).toBeLessThan(MIRROR_CELLS ** 2);
    for (const kind of ["mirror", "flower", "patch", "dots"]) expect(tileSvg).toContain(`class="${kind}"`);
    for (const [, c] of tileSvg.matchAll(/(?:fill|stroke)="(#[0-9A-F]{6})"/g)) expect([...CRAFT_COLOURS, "#EEF3F8"]).toContain(c);
  });

  test("snow comes as dots or six-armed flakes", () => {
    expect(snow(100, 5, [1, 2], 1).match(/<circle/g)).toHaveLength(5);
    const flakes = snow(100, 4, [5, 9], 2, "flakes");
    expect(flakes.match(/<g transform/g)).toHaveLength(4);
    expect(flakes.match(/rotate\((0|60|120)\)"/g)).toHaveLength(12);
  });

  test("sprinkles are round or long, in the sprinkle colours", () => {
    const s = sprinkles(200, 4, 40);
    const round = (s.match(/<circle/g) || []).length / 2;
    const long = (s.match(/<rect/g) || []).length;
    expect(round + long).toBe(40);
    expect(long).toBeGreaterThan(0);
    for (const [, c] of s.matchAll(/fill="(#[0-9A-F]{6})"/g)) expect(SPRINKLES).toContain(c);
  });

  test("the Diwali scene has every firework, a moonless sky and lamps on the steps and the river", () => {
    const scene = diwaliScene();
    expect(scene.match(/class="burst"/g)).toHaveLength(BURSTS.length);
    expect(scene).not.toMatch(/moon/i);
    expect((scene.match(/class="bob"/g) || []).length).toBe(14);
    expect((scene.match(/fill="#C2592B"/g) || []).length).toBeGreaterThan(50);
    expect(scene).toContain("prefers-reduced-motion");
    expect(diwaliSrc()).toBe(`data:image/svg+xml,${encodeURIComponent(scene)}`);
  });

  test("the toys are a jhumka, a lattu, a kite, an elephant and bangles", () => {
    expect(Object.keys(TOYS)).toEqual(["jhumka", "lattu", "patang", "elephant", "bangles"]);
    for (const name of Object.keys(TOYS)) expect(toySrc(name)).toMatch(/^data:image\/svg\+xml,%3Csvg/);
    expect(TOYS.jhumka().match(/r="5"/g)).toHaveLength(9);
    expect(TOYS.bangles().match(/<ellipse cx="100" cy="\d+" rx="58"/g)).toHaveLength(7);
  });

  test("Santa waves unless the visitor prefers less motion", () => {
    expect(SANTA_SVG).toContain('class="wave"');
    expect(SANTA_SVG).toContain("prefers-reduced-motion");
    expect(SANTA_SRC.startsWith("data:image/svg+xml,")).toBe(true);
  });
});

describe("the shop's hero follows the look", () => {
  const shop = (mode) => {
    wear(mode);
    Object.assign(server.routes, { "GET /products": [], "GET /origins": [], "GET /categories": [] });
    return renderAt(<Themed><Store /></Themed>, { route: "/store" });
  };

  test("default shows the craftsman painting a blue pottery vase", async () => {
    shop("default");
    expect(await screen.findByTestId("store-hero")).toBeInTheDocument();
    expect(screen.getByTestId("pottery-scene")).toBeInTheDocument();
    expect(screen.queryByTestId("hero-scene")).toBeNull();
    expect(screen.getByTestId("hero-title")).toHaveClass("ao-hero-title");
    sameWords();
  });

  // A theme only changes the picture: the words, the button and the collection stay the same
  const sameWords = () => {
    expect(screen.getByTestId("hero-title")).toHaveTextContent("Wear a story,carry a legacy.");
    expect(screen.getByText("Handcrafted in India")).toBeInTheDocument();
    expect(screen.getByTestId("explore-store-button")).toHaveTextContent("Shop the collection");
    expect(server.calls.filter((c) => c.url === "/products").every((c) => !("mode" in (c.params || {})) && !("look" in (c.params || {})))).toBe(true);
  };

  test("Christmas brings Santa, and the same collection", async () => {
    shop("christmas");
    expect(await screen.findByTestId("christmas-hero")).toBeInTheDocument();
    expect(screen.getByTestId("santa")).toHaveAttribute("alt", "Santa Claus waving and holding a wrapped gift");
    sameWords();
    fireEvent.click(screen.getByTestId("explore-store-button"));
  });

  test("hand work puts the same words in the middle of the artisans' table", async () => {
    shop("handwork");
    expect(await screen.findByTestId("handwork-hero")).toContainElement(screen.getByTestId("handwork-art"));
    expect(screen.queryByTestId("store-hero")).toBeNull();
    sameWords();
    fireEvent.click(screen.getByTestId("explore-store-button"));
  });

  test("block print shows the block-printing workshop, with the same words", async () => {
    shop("blockprint");
    expect(await screen.findByTestId("workshop-scene")).toBeInTheDocument();
    expect(screen.queryByTestId("sujani-scene")).toBeNull();
    sameWords();
  });

  test("handicrafts shows village jackets being made, with the same words", async () => {
    shop("handicrafts");
    expect(await screen.findByTestId("sujani-scene")).toBeInTheDocument();
    expect(screen.queryByTestId("hero-scene")).toBeNull();
    sameWords();
  });

  test("fun keeps the open jewellery drawer", async () => {
    shop("fun");
    expect(await screen.findByTestId("hero-scene")).toBeInTheDocument();
    expect(screen.queryByTestId("pottery-scene")).toBeNull();
    sameWords();
  });

  test("festive lets the river scene be the picture", async () => {
    shop("festive");
    expect(await screen.findByTestId("festive-hero")).toBeInTheDocument();
    expect(screen.queryByTestId("store-hero")).toBeNull();
    sameWords();
    fireEvent.click(screen.getByTestId("explore-store-button"));
  });
});
