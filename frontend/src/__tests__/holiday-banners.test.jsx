import fs from "fs";
import path from "path";
import { act, fireEvent, screen, within } from "@testing-library/react";
import * as motion from "framer-motion";
import { renderAt, product, CATS } from "@/test-utils/render";
import { BANNERS, HolidayBanners, OVER, STAY, saleLine } from "@/components/site/HolidayBanners";
import Store from "@/pages/Store";

jest.mock("@/lib/api", () => require("@/test-utils/mockApi").apiModule());
jest.mock("framer-motion", () => ({ ...jest.requireActual("framer-motion"), useReducedMotion: jest.fn(() => false) }));
const { server } = require("@/test-utils/mockApi");

const at = (when) => jest.useFakeTimers().setSystemTime(new Date(when));
const shown = () => BANNERS.find((b) => screen.getByTestId(`holiday-${b.k}`).getAttribute("aria-hidden") === "false").k;
const press = (name) => fireEvent.click(screen.getByRole("button", { name }));
const wait = (ms) => act(async () => { jest.advanceTimersByTime(ms); });

beforeEach(() => {
  motion.useReducedMotion.mockReturnValue(false);
  at("2026-12-24T12:00:00+05:30");
  server.routes["GET /categories"] = [...CATS, { id: "home", name: "Home Décor/Linen", parent_id: null, position: 9, count: 1 }];
});
afterEach(() => jest.useRealTimers());

test("there are at least four, each with its own picture and words, on the home page", async () => {
  expect(BANNERS.length).toBeGreaterThanOrEqual(4);
  expect(new Set(BANNERS.map((b) => b.title)).size).toBe(BANNERS.length);
  BANNERS.forEach((b) => {
    expect(fs.existsSync(path.join(process.cwd(), `public/holiday/${b.k}.webp`))).toBe(true);
    expect(b.alt).toMatch(/^Prema the peacock/);
  });
  server.routes["GET /products"] = [product()];
  renderAt(<Store />, { route: "/store" });
  await wait(0);
  expect(screen.getByTestId("holiday-banners")).toBeInTheDocument();
});

test("they follow one another, wait while someone is reading, and can be paused", async () => {
  renderAt(<HolidayBanners pieces={[]} />);
  await wait(0);
  expect(shown()).toBe("sleigh");
  await wait(STAY);
  expect(shown()).toBe("tree");
  const box = screen.getByTestId("holiday-banners");
  fireEvent.mouseEnter(box);
  await wait(STAY * 2);
  expect(shown()).toBe("tree");
  fireEvent.mouseLeave(box);
  press("Pause the banners");
  await wait(STAY * 2);
  expect(shown()).toBe("tree");
  press("Play the banners");
  await wait(STAY);
  expect(shown()).toBe("gifts");
  fireEvent.focus(box);
  await wait(STAY);
  expect(shown()).toBe("gifts");
  fireEvent.blur(box);
  await wait(STAY);
  expect(shown()).toBe("newyear");
});

test("the arrows, the dots and a swipe go to another, round and round", async () => {
  renderAt(<HolidayBanners pieces={[]} />);
  await wait(0);
  press("Previous banner");
  expect(shown()).toBe("chai");
  press("Next banner");
  expect(shown()).toBe("sleigh");
  press(/^Banner 4/);
  expect(shown()).toBe("newyear");
  const swipe = (a, b) => {
    const box = screen.getByTestId("holiday-banners");
    fireEvent.touchStart(box, { touches: [{ clientX: a }] });
    fireEvent.touchEnd(box, { changedTouches: [{ clientX: b }] });
  };
  swipe(300, 100);
  expect(shown()).toBe("chai");
  swipe(100, 300);
  expect(shown()).toBe("newyear");
  swipe(100, 110); // only a press
  expect(shown()).toBe("newyear");
});

test("each button opens its own shelf, or the whole shop if there is no such shelf", async () => {
  renderAt(<HolidayBanners pieces={[]} />);
  await wait(0);
  const opens = (k) => within(screen.getByTestId(`holiday-${k}`)).getByRole("link", { hidden: true }).getAttribute("href");
  expect(opens("sleigh")).toBe("/shop");
  expect(opens("tree")).toBe("/shop?category=home");
  expect(opens("gifts")).toBe("/shop");
  expect(opens("newyear")).toBe("/shop?category=sarees");
});

test("a sale is only spoken of when prices really are reduced", async () => {
  const cut = (n, more) => product({ price: 1000, sale_price: 1000 - n * 10, in_stock: true, ...more });
  const full = product({ price: 1000, sale_price: null, in_stock: true });
  expect(saleLine([])).toBeNull();
  expect(saleLine([full, product({ price: null, sale_price: null })])).toBeNull();
  expect(saleLine([full, cut(-20), cut(60, { in_stock: false }), cut(40, { for_sale: false })])).toBeNull();
  expect(saleLine([full, cut(40), cut(25)])).toBe("Up to 40% off");
  expect(saleLine([cut(40), cut(25)])).toBe("Up to 40% off");
  expect(saleLine([cut(40), cut(40)])).toBe("40% off everything");
  // The holiday prices end with the season, and shoppers are told when
  const ours = cut(40, { holiday_sale: 600 });
  expect(saleLine([ours, ours])).toBe("40% off everything until 6 January");
  expect(saleLine([ours, full])).toBe("Up to 40% off until 6 January");
  expect(saleLine([ours, cut(40)])).toBe("40% off everything");
  const { unmount } = renderAt(<HolidayBanners pieces={[full]} />);
  await wait(0);
  expect(screen.getByTestId("holiday-offer")).toHaveTextContent(/^Holiday specials$/);
  unmount();
  renderAt(<HolidayBanners pieces={[cut(40)]} />);
  await wait(0);
  expect(screen.getByTestId("holiday-offer")).toHaveTextContent("Holiday sale: 40% off everything");
});

test("with less motion they stay still until asked, and after the season they are gone", async () => {
  motion.useReducedMotion.mockReturnValue(true);
  const { unmount } = renderAt(<HolidayBanners pieces={[]} />);
  await wait(STAY * 3);
  expect(shown()).toBe("sleigh");
  expect(screen.queryByRole("button", { name: "Pause the banners" })).toBeNull();
  press("Next banner");
  expect(shown()).toBe("tree");
  unmount();
  at(OVER);
  renderAt(<HolidayBanners pieces={[]} />);
  await wait(0);
  expect(screen.queryByTestId("holiday-banners")).toBeNull();
});
