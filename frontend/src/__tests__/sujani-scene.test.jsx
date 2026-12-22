import { act, render, screen } from "@testing-library/react";
import { useReducedMotion } from "framer-motion";
import { MIRRORS, PATCHES, PRINTS, RACK, STAGES, SujaniScene, ZARI_LINES } from "@/components/site/SujaniScene";

jest.mock("framer-motion", () => ({ ...jest.requireActual("framer-motion"), useReducedMotion: jest.fn(() => false) }));

afterEach(() => {
  jest.useRealTimers();
  useReducedMotion.mockReturnValue(false);
});

const at = (k) => STAGES.find(([s]) => s === k)[1];

describe("making a village jacket", () => {
  test("patches are brought in, stitched, given mirror work, zari and embroidery, then a rack of jackets swings in", () => {
    jest.useFakeTimers();
    const { container, unmount } = render(<SujaniScene className="w-full" />);
    const svg = screen.getByRole("img", { name: /Village women bring patches, crafters stitch them into a patchwork jacket with mirror work, zari and embroidery, then a rack of Ajrak, Sujani and Rajasthani jackets/ });
    expect(svg).toHaveClass("w-full");

    // the women bring baskets of patches; the patches go down into the chalked jacket
    expect(svg).toHaveAttribute("data-stage", "bring");
    expect(screen.getAllByTestId("bearer")).toHaveLength(2);
    expect(screen.getAllByTestId("basket-patches")).toHaveLength(2);
    expect(screen.getByTestId("chalk")).toBeInTheDocument();
    expect(screen.getAllByTestId("patch")).toHaveLength(PATCHES.length);
    expect(screen.getAllByTestId("crafter")).toHaveLength(2);

    // then the crafters sew: only their needle hands move, never their whole arms
    act(() => jest.advanceTimersByTime(at("stitch")));
    expect(svg).toHaveAttribute("data-stage", "stitch");
    expect(screen.getAllByTestId("needle-hand")).toHaveLength(2);
    expect(screen.getByTestId("lining")).toBeInTheDocument();
    expect(screen.getAllByTestId("seam").length).toBeGreaterThan(0);

    // mirror work, then zari and embroidery on top
    act(() => jest.advanceTimersByTime(at("mirror") - at("stitch")));
    expect(svg).toHaveAttribute("data-stage", "mirror");
    expect(screen.getAllByTestId("mirror")).toHaveLength(MIRRORS.length);
    act(() => jest.advanceTimersByTime(at("zari") - at("mirror")));
    expect(svg).toHaveAttribute("data-stage", "zari");
    expect(screen.getAllByTestId("zari")).toHaveLength(ZARI_LINES.length);
    expect(screen.getAllByTestId("bloom").length).toBeGreaterThan(0);
    expect(screen.queryByTestId("rack")).toBeNull();

    // and the finished jackets
    act(() => jest.advanceTimersByTime(at("reveal") - at("zari")));
    expect(svg).toHaveAttribute("data-stage", "reveal");
    expect(screen.queryByTestId("workroom")).toBeNull();
    for (const j of RACK) expect(screen.getByTestId(`jacket-${j.k}`)).toBeInTheDocument();

    // a picture only: no words anywhere in it
    expect(container.querySelectorAll("text")).toHaveLength(0);
    unmount();
  });

  test("the rack has Ajrak, Sujani and Rajasthani jackets in real prints, and the stages run in order", () => {
    expect(STAGES.map(([k]) => k)).toEqual(["bring", "stitch", "mirror", "zari", "reveal"]);
    for (let i = 1; i < STAGES.length; i++) expect(STAGES[i][1]).toBeGreaterThan(STAGES[i - 1][1]);
    for (const kind of ["ajrak", "sujani", "rajasthani"]) expect(RACK.some((j) => j.k.startsWith(kind))).toBe(true);
    for (const j of RACK) expect(j.print === "patchwork" || j.print in PRINTS).toBe(true);
    for (const p of PATCHES) expect(PRINTS).toHaveProperty(p.k);
    expect(RACK.filter((j) => j.print === "patchwork")).toHaveLength(1);
    expect(new Set(RACK.map((j) => j.k)).size).toBe(RACK.length);
  });

  test("with reduced motion it is simply the rack of jackets, with their mirror work and zari", () => {
    useReducedMotion.mockReturnValue(true);
    const { container } = render(<SujaniScene />);
    expect(screen.getByTestId("sujani-scene")).toHaveAttribute("data-stage", "reveal");
    expect(screen.getAllByTestId(/^jacket-/)).toHaveLength(RACK.length);
    expect(screen.queryByTestId("crafter")).toBeNull();
    expect(screen.queryByTestId("bearer")).toBeNull();
    expect(container.querySelectorAll("text")).toHaveLength(0);
  });
});
