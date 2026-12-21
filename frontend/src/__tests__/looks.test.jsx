import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderAt } from "@/test-utils/render";
import { FONTS, MODES, ModeProvider, loadFont, readMode, useMode } from "@/context/ModeContext";
import { ModePicker, Swatch } from "@/components/site/ModePicker";
import { Backdrop } from "@/components/site/Backdrop";
import { ART, TOYS_AT, TREES } from "@/components/site/LookArt";
import { crackle, seeded, snow, sprinkles, SPRINKLES } from "@/components/site/looks";
import { BURSTS, diwaliScene, diwaliSrc } from "@/components/site/diwali";
import { TOYS, toySrc } from "@/components/site/toys";
import { SANTA_SRC, SANTA_SVG } from "@/components/site/santa";
import Store from "@/pages/Store";

jest.mock("@/lib/api", () => require("@/test-utils/mockApi").apiModule());
const { server } = require("@/test-utils/mockApi");

const at = (search) => window.history.replaceState(null, "", `/store${search}`);
afterEach(() => {
  at("");
  document.head.querySelectorAll("link[id^=ao-font-]").forEach((l) => l.remove());
  delete document.documentElement.dataset.mode;
});

function Show() {
  const { mode } = useMode();
  return <output data-testid="mode">{mode}</output>;
}

describe("choosing a look", () => {
  test("starts on the default look, then the last choice, and a link can ask for one", () => {
    expect(readMode()).toBe("default");
    localStorage.setItem("ao-mode", "fun");
    expect(readMode()).toBe("fun");
    localStorage.setItem("ao-mode", "holiday"); // a look that no longer exists
    expect(readMode()).toBe("default");
    at("?look=christmas");
    expect(readMode()).toBe("christmas");
    expect(localStorage.getItem("ao-mode")).toBe("christmas");
    at("?look=nonsense");
    expect(readMode()).toBe("christmas");
  });

  test("the four looks are default, Christmas, festive and fun, each with its own font where needed", () => {
    expect(MODES.map((m) => m.k)).toEqual(["default", "christmas", "festive", "fun"]);
    expect(Object.keys(FONTS)).toEqual(["christmas", "festive", "fun"]);
  });

  test("a look's typeface is fetched once, and the default look needs none", () => {
    loadFont("default");
    expect(document.getElementById("ao-font-default")).toBeNull();
    loadFont("festive");
    loadFont("festive");
    const links = document.head.querySelectorAll("#ao-font-festive");
    expect(links).toHaveLength(1);
    expect(links[0].href).toContain("Yatra+One");
  });

  test("the provider marks the page with the look and ignores unknown ones", () => {
    let set;
    function Grab() {
      set = useMode().setMode;
      return null;
    }
    render(<ModeProvider><Grab /><Show /></ModeProvider>);
    expect(document.documentElement.dataset.mode).toBe("default");
    act(() => set("festive"));
    expect(screen.getByTestId("mode")).toHaveTextContent("festive");
    expect(document.documentElement.dataset.mode).toBe("festive");
    expect(localStorage.getItem("ao-mode")).toBe("festive");
    act(() => set("spooky"));
    expect(screen.getByTestId("mode")).toHaveTextContent("festive");
  });

  test("the picker lists every look and switches to the one chosen", async () => {
    const user = userEvent.setup();
    render(<ModeProvider><ModePicker /><Show /></ModeProvider>);
    await user.click(screen.getByTestId("mode-picker"));
    const menu = await screen.findByTestId("mode-menu");
    const options = within(menu).getAllByRole("radio");
    expect(options.map((o) => o.textContent)).toEqual(MODES.map((m) => m.l + m.d));
    expect(within(menu).getByTestId("mode-default")).toHaveAttribute("aria-checked", "true");
    await user.click(within(menu).getByTestId("mode-christmas"));
    expect(screen.getByTestId("mode")).toHaveTextContent("christmas");
    await waitFor(() => expect(screen.queryByTestId("mode-menu")).toBeNull());
    await user.click(screen.getByTestId("mode-picker"));
    expect(await screen.findByTestId("mode-christmas")).toHaveAttribute("aria-checked", "true");
  });

  test("a swatch is decoration, hidden from screen readers", () => {
    const { container } = render(<Swatch colors={["#000000", "#ffffff", "#ff0000"]} />);
    expect(container.firstChild).toHaveAttribute("aria-hidden");
    expect(container.firstChild).toHaveClass("rounded-full");
  });
});

describe("each look's backdrop", () => {
  const show = (mode) => {
    localStorage.setItem("ao-mode", mode);
    return render(<ModeProvider><Backdrop /></ModeProvider>);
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
    localStorage.setItem("ao-mode", mode);
    Object.assign(server.routes, { "GET /products": [], "GET /origins": [], "GET /categories": [] });
    return renderAt(<ModeProvider><Store /></ModeProvider>, { route: "/store" });
  };

  test("default keeps the still life", async () => {
    shop("default");
    expect(await screen.findByTestId("store-hero")).toBeInTheDocument();
    expect(screen.getByTestId("hero-title")).toHaveClass("ao-hero-title");
  });

  test("Christmas brings Santa and Christmas gifts", async () => {
    shop("christmas");
    expect(await screen.findByTestId("christmas-hero")).toBeInTheDocument();
    expect(screen.getByTestId("santa")).toHaveAttribute("alt", "Santa Claus waving and holding a wrapped gift");
    expect(screen.getByTestId("hero-title")).toHaveTextContent("Gifts made by hand, wrapped for Christmas");
    fireEvent.click(screen.getByText("Shop Christmas gifts"));
  });

  test("festive lets the river scene be the picture", async () => {
    shop("festive");
    expect(await screen.findByTestId("festive-hero")).toBeInTheDocument();
    expect(screen.queryByTestId("store-hero")).toBeNull();
    expect(screen.getByTestId("hero-title")).toHaveTextContent("Light up Diwali with something made by hand");
    fireEvent.click(screen.getByText("Shop Diwali gifts"));
  });
});
