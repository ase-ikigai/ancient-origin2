import { act, render, screen } from "@testing-library/react";
import { useReducedMotion } from "framer-motion";
import { MIRRORS, PATCHES, PRINTS, RACK, SEAM_STITCHES, SEWING, STAGES, SujaniScene, ZARI_LINES } from "@/components/site/SujaniScene";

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

    // then the crafters sew by hand: one hand holds the cloth, the other draws needle and thread,
    // and the seams fill in stitch by stitch
    act(() => jest.advanceTimersByTime(at("stitch")));
    expect(svg).toHaveAttribute("data-stage", "stitch");
    for (const id of ["holding-hand", "sewing-arm", "needle-hand", "thread"]) expect(screen.getAllByTestId(id)).toHaveLength(2);
    expect(screen.getByTestId("lining")).toBeInTheDocument();
    expect(screen.getAllByTestId("seam-stitch")).toHaveLength(SEAM_STITCHES.length);

    // mirror work, then zari and embroidery on top
    act(() => jest.advanceTimersByTime(at("mirror") - at("stitch")));
    expect(svg).toHaveAttribute("data-stage", "mirror");
    // each mirror is laid on, then stitched down with a ring of thread
    expect(screen.getAllByTestId("mirror")).toHaveLength(MIRRORS.length);
    expect(screen.getAllByTestId("mirror-ring")).toHaveLength(MIRRORS.length);
    expect(screen.queryByTestId("bloom")).toBeNull();
    act(() => jest.advanceTimersByTime(at("zari") - at("mirror")));
    expect(svg).toHaveAttribute("data-stage", "zari");
    expect(screen.getAllByTestId("zari")).toHaveLength(ZARI_LINES.length);
    // and the flowers are embroidered petal by petal
    const blooms = screen.getAllByTestId("bloom").length;
    expect(blooms).toBeGreaterThan(0);
    expect(screen.getAllByTestId("petal")).toHaveLength(blooms * 5);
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

  test("a stitch goes into the cloth, draws the thread up and out, and comes back for the next", () => {
    const { HAND, ELBOW, times } = SEWING;
    for (const v of [HAND.x, HAND.y, ELBOW.x, ELBOW.y]) expect(v).toHaveLength(times.length);
    expect(times[0]).toBe(0);
    expect(times[times.length - 1]).toBe(1);
    // ends where it started, so the loop has no jump
    expect(HAND.x[0]).toBe(HAND.x[HAND.x.length - 1]);
    expect(HAND.y[0]).toBe(HAND.y[HAND.y.length - 1]);
    // the needle starts at the cloth and is drawn well up above it
    expect(Math.hypot(HAND.x[0] - SEWING.WORK[0], HAND.y[0] - SEWING.WORK[1])).toBeLessThan(6);
    expect(Math.min(...HAND.y)).toBeLessThan(SEWING.WORK[1] - 50);
    // every seam stitch is a short dash, sewn within the stitching stage
    for (const t of SEAM_STITCHES) expect(Math.hypot(t.x2 - t.x1, t.y2 - t.y1)).toBe(5);
    expect(Math.max(...SEAM_STITCHES.map((t) => t.at))).toBeLessThan((at("mirror") - at("stitch")) / 1000);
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
