import { act, render, screen } from "@testing-library/react";
import { useReducedMotion } from "framer-motion";
import { PATCHES, PRINTS, RACK, STAGES, SujaniScene } from "@/components/site/SujaniScene";

jest.mock("framer-motion", () => ({ ...jest.requireActual("framer-motion"), useReducedMotion: jest.fn(() => false) }));

afterEach(() => {
  jest.useRealTimers();
  useReducedMotion.mockReturnValue(false);
});

const at = (k) => STAGES.find(([s]) => s === k)[1];

describe("the sujani jackets picture", () => {
  test("crafters piece a patchwork jacket together, then a rack of finished jackets swings in", () => {
    jest.useFakeTimers();
    const { container, unmount } = render(<SujaniScene className="w-full" />);
    const svg = screen.getByRole("img", { name: /Crafters piecing together a patchwork sujani jacket, then a rack of colourful sujani jackets/ });
    expect(svg).toHaveClass("w-full");
    expect(svg).toHaveAttribute("data-stage", "make");

    // the making: three crafters sewing, the patches, the lining and the seams
    expect(screen.getAllByTestId("crafter")).toHaveLength(3);
    expect(screen.getAllByTestId("sewing-arm")).toHaveLength(3);
    expect(screen.getAllByTestId("patch")).toHaveLength(PATCHES.length);
    expect(screen.getByTestId("lining")).toBeInTheDocument();
    expect(screen.getAllByTestId("seam").length).toBeGreaterThan(0);
    expect(screen.queryByTestId("rack")).toBeNull();

    // then the rack, every jacket on it
    act(() => jest.advanceTimersByTime(at("reveal")));
    expect(svg).toHaveAttribute("data-stage", "reveal");
    for (const j of RACK) expect(screen.getByTestId(`jacket-${j.k}`)).toBeInTheDocument();

    // a picture only: no words anywhere in it
    expect(container.querySelectorAll("text")).toHaveLength(0);
    unmount();
  });

  test("every jacket is in a print that exists, the patches use them too, and the stages run in order", () => {
    expect(STAGES.map(([k]) => k)).toEqual(["make", "reveal"]);
    expect(STAGES[1][1]).toBeGreaterThan(STAGES[0][1]);
    for (const j of RACK) expect(j.print === "patchwork" || j.print in PRINTS).toBe(true);
    for (const p of PATCHES) expect(PRINTS).toHaveProperty(p.k);
    expect(RACK.filter((j) => j.print === "patchwork")).toHaveLength(1);
    expect(new Set(RACK.map((j) => j.k)).size).toBe(RACK.length);
  });

  test("with reduced motion it is simply the rack of jackets, without the crafters", () => {
    useReducedMotion.mockReturnValue(true);
    const { container } = render(<SujaniScene />);
    expect(screen.getByTestId("sujani-scene")).toHaveAttribute("data-stage", "reveal");
    expect(screen.getAllByTestId(/^jacket-/)).toHaveLength(RACK.length);
    expect(screen.queryByTestId("crafter")).toBeNull();
    expect(screen.queryByTestId("workroom")).toBeNull();
    expect(container.querySelectorAll("text")).toHaveLength(0);
  });
});
