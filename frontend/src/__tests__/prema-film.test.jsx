import { act, fireEvent, render, screen, within } from "@testing-library/react";
import * as motion from "framer-motion";
import { PHONE, PremaFilm, PremaStory } from "@/components/site/PremaFilm";
import { between, END, featherAt, gate, LINES, lineAt, neck, SCENES, track } from "@/lib/premaFilm";

jest.mock("framer-motion", () => ({ ...jest.requireActual("framer-motion"), useReducedMotion: jest.fn(() => false), useInView: jest.fn(() => false) }));

let frames; // what waits for the next frame, and the clock they are given
let now;
const pass = (ms) => act(() => {
  for (const till = now + ms; now < till;) {
    now = Math.min(till, now + 50);
    const due = frames;
    frames = new Map();
    due.forEach((f) => f(now));
  }
});
beforeEach(() => {
  frames = new Map();
  now = 1000;
  let id = 0;
  jest.spyOn(window, "requestAnimationFrame").mockImplementation((f) => { frames.set(++id, f); return id; });
  jest.spyOn(window, "cancelAnimationFrame").mockImplementation((n) => frames.delete(n));
  motion.useReducedMotion.mockReturnValue(false);
  motion.useInView.mockReturnValue(false);
});
afterEach(() => jest.restoreAllMocks());

const film = () => screen.getByRole("img");
const part = (name) => film().querySelector(`[data-m="${name}"]`);
const shown = (name) => part(name).getAttribute("visibility") === "visible";
const to = (t) => fireEvent.change(screen.getByTestId("film-bar"), { target: { value: String(t) } });
const says = () => screen.getByTestId("film-line").textContent;

describe("the story of Prema the Peacock", () => {
  test("opens on its title, and is told in the owner's order", () => {
    render(<PremaFilm />);
    expect(shown("title")).toBe(true);
    expect(part("title-words")).toHaveTextContent("The story ofPrema the Peacock");
    // In a park, sad: a hanging head, a tear, a grey day
    to(5.6);
    expect(shown("title")).toBe(false);
    expect([shown("park"), shown("studio"), shown("shop"), shown("tear"), shown("grey")]).toEqual([true, false, false, true, true]);
    expect(says()).toMatch(/kept in a park/);
    const low = film().querySelector(".pd-head").getAttribute("transform");
    to(8);
    expect(says()).toMatch(/sad/);
    // The sign, close enough to read
    to(14);
    expect(part("sign")).toHaveTextContent("MODELSNEEDEDContact:2200440057for more info");
    expect(PHONE).toBe("2200440057");
    expect(part("lens").getAttribute("transform")).toMatch(/scale\(2\.35\)/);
    expect([shown("grey"), shown("tear")]).toEqual([false, false]);
    expect(film().querySelector(".pd-head").getAttribute("transform")).not.toBe(low);
    // Off she goes, through the open gate
    to(19.5);
    expect(says()).toMatch(/off she went/);
    expect(part("gate").getAttribute("d")).toBe(gate(1));
    // Her best, with every feather, then the boss's answer
    to(28.05);
    expect([shown("park"), shown("studio"), shown("burst"), shown("smile"), shown("said")]).toEqual([false, true, true, true, false]);
    expect(says()).toMatch(/every feather/);
    to(32.3);
    expect(shown("said")).toBe(true);
    expect(part("said")).toHaveTextContent("You’re selected!");
    expect([shown("thumb"), shown("clipboard"), shown("petals")]).toEqual([true, false, true]);
    // And then the story begins
    to(END);
    expect([shown("studio"), shown("shop"), shown("begins")]).toEqual([false, true, true]);
    expect(part("begins")).toHaveTextContent("And then the story begins…");
    expect(says()).toBe("And then the story begins.");
  });

  test("she is the natural peacock all the way through: nothing is ever put on her", () => {
    render(<PremaFilm />);
    const worn = () => [...part("bird").querySelectorAll("path, circle, ellipse, text")].length;
    const first = worn();
    for (let t = 0; t <= END; t += 0.5) {
      to(t);
      expect(worn()).toBe(first);
      expect(film().innerHTML).not.toMatch(/NaN|undefined|Infinity/);
    }
    expect(part("bird")).not.toHaveTextContent(/./);
  });

  test("begins by itself once seen, can be paused and carried on, and be watched again", () => {
    const { rerender } = render(<PremaFilm />);
    pass(500);
    expect(screen.getByTestId("film-bar").value).toBe("0"); // not on the screen yet
    motion.useInView.mockReturnValue(true);
    rerender(<PremaFilm />);
    pass(5000);
    expect(says()).toMatch(/kept in a park/);
    const button = screen.getByTestId("film-play");
    expect(button).toHaveAccessibleName("Pause");
    fireEvent.click(button);
    const at = screen.getByTestId("film-bar").value;
    pass(3000);
    expect(screen.getByTestId("film-bar").value).toBe(at);
    expect(button).toHaveAccessibleName("Play");
    fireEvent.click(button);
    // A page left alone for a minute carries on from where it was
    act(() => { const due = frames; frames = new Map(); due.forEach((f) => f(now)); });
    act(() => { now += 60000; const due = frames; frames = new Map(); due.forEach((f) => f(now)); });
    expect(Number(screen.getByTestId("film-bar").value)).toBeLessThan(Number(at) + 0.3);
    pass(END * 1000);
    expect(button).toHaveAccessibleName("Watch it again");
    expect(frames.size).toBe(0);
    fireEvent.click(button);
    pass(1000);
    expect(shown("title")).toBe(true);
    expect(button).toHaveAccessibleName("Pause");
  });

  test("with less motion it rests on its last picture with the words to read, and plays only if asked", () => {
    motion.useReducedMotion.mockReturnValue(true);
    motion.useInView.mockReturnValue(true);
    render(<PremaStory />);
    expect(screen.getByRole("heading")).toHaveTextContent("The story of Prema the Peacock");
    expect(shown("begins")).toBe(true);
    expect(frames.size).toBe(0);
    expect(within(screen.getByTestId("film-words")).getAllByRole("listitem")).toHaveLength(LINES.length - 1);
    fireEvent.click(screen.getByTestId("film-play"));
    pass(1000);
    expect(shown("title")).toBe(true);
  });
});

test("the film's clockwork", () => {
  expect([between(0, 1, 3), between(2, 1, 3), between(9, 1, 3)]).toEqual([0, 0.5, 1]);
  const points = [[1, 10], [2, 20], [3, 20]];
  expect([0, 1.5, 2.5, 9].map((t) => track(t, points))).toEqual([10, 15, 20, 20]);
  expect([0, 4, END].map(lineAt)).toEqual([0, 1, LINES.length - 1]);
  expect(SCENES.map(([name]) => name)).toEqual(["park", "studio", "shop"]);
  // With her head at rest her neck is the drawing itself
  expect(neck({ x: 0, y: 0, turn: 0 })).toBe("M190 368C190 330 212 316 226 296C240 276 228 252 229 226C230 203 244 190 262 190C281 190 292 204 290 221C288 238 275 243 270 258C264 278 281 304 281 340C281 384 254 408 228 408C204 408 190 392 190 368Z");
  expect(featherAt(88, 1)).toBe(88);
  expect(Math.abs(featherAt(88, 0) - featherAt(-88, 0))).toBeLessThan(15); // folded into a train
});
