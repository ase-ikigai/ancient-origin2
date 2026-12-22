import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MakersScene } from "@/components/site/MakersScene";

const mockMotion = { still: false };
jest.mock("framer-motion", () => ({ useReducedMotion: () => mockMotion.still }));
afterEach(() => { mockMotion.still = false; });
const moves = (el) => [...el.querySelectorAll("animate, animateTransform")];

test("all three makers work, and every movement is one a browser will play", () => {
  render(<MakersScene />);
  for (const who of ["tailor", "carpenter", "painter"]) expect(moves(screen.getByTestId(who)).length).toBeGreaterThan(5);
  for (const m of moves(screen.getByTestId("makers-scene"))) {
    // A browser ignores a movement whose times don't match its values, or don't run from 0 up to 1
    const n = m.getAttribute("values").split(";").length;
    const times = m.getAttribute("keyTimes").split(";").map(Number);
    expect(times).toHaveLength(n);
    expect([times[0], times[n - 1]]).toEqual([0, 1]);
    expect([...times].sort((a, b) => a - b)).toEqual(times);
    if (m.getAttribute("keySplines")) expect(m.getAttribute("keySplines").split(";")).toHaveLength(n - 1);
    expect(m.getAttribute("values")).not.toMatch(/NaN|undefined/);
  }
});

test("it can be paused and played again", async () => {
  render(<MakersScene />);
  const svg = Object.assign(screen.getByTestId("makers-scene"), { pauseAnimations: jest.fn(), unpauseAnimations: jest.fn() });
  await userEvent.click(screen.getByRole("button", { name: "Pause the animation" }));
  expect(svg.pauseAnimations).toHaveBeenCalledTimes(1);
  await userEvent.click(screen.getByRole("button", { name: "Play the animation" }));
  expect(svg.unpauseAnimations).toHaveBeenCalledTimes(1);
});

test("with reduced motion it is simply drawn finished", () => {
  mockMotion.still = true;
  render(<MakersScene />);
  expect(moves(screen.getByTestId("makers-scene"))).toHaveLength(0);
  expect(screen.getAllByTestId("feather")).toHaveLength(6);
  expect(screen.queryByTestId("makers-pause")).toBeNull();
});
