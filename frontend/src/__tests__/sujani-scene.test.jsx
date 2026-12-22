import { act, render, screen } from "@testing-library/react";
import { useReducedMotion } from "framer-motion";
import { BLOOMS, MIRRORS, PATCHES, PLANS, pose, PRINTS, RACK, RIGHT_LAG, SEAM_STITCHES, STAGES, SujaniScene, TRACKS, ZARI_LINES } from "@/components/site/SujaniScene";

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

  test("the needle travels over the whole jacket: every seam on both halves, every mirror and flower", () => {
    // her hand really gets to every place her needle is sent
    for (const moves of Object.values(PLANS)) {
      for (let i = 1; i < moves.length; i++) expect(moves[i].at).toBeGreaterThan(moves[i - 1].at);
      for (const m of moves.filter((x) => !x.pull)) {
        const q = pose(m);
        expect(Math.hypot(q.near.hand[0] - q.work[0], q.near.hand[1] - q.work[1])).toBeLessThan(1);
        // she leans in a little at most, and stays on her seat
        expect(Math.abs(q.lean[0])).toBeLessThanOrEqual(14);
        expect(Math.abs(q.lean[1])).toBeLessThanOrEqual(6);
      }
      // drawing the thread takes her hand away from the work
      for (const m of moves.filter((x) => x.pull)) {
        const q = pose(m);
        expect(Math.hypot(q.near.hand[0] - q.work[0], q.near.hand[1] - q.work[1])).toBeGreaterThan(20);
      }
    }
    // every seam between the patches is stitched, on both halves of the jacket
    for (const y of [38, 84, 130]) {
      for (const side of [-1, 1]) expect(SEAM_STITCHES.filter((t) => t.y1 === y && t.y2 === y && Math.sign(t.x1) === side).length).toBeGreaterThan(5);
    }
    for (const x of [-51, 51]) {
      const ys = SEAM_STITCHES.filter((t) => t.x1 === x && t.x2 === x).flatMap((t) => [t.y1, t.y2]);
      expect(Math.min(...ys)).toBeLessThan(0);
      expect(Math.max(...ys)).toBeGreaterThan(165);
    }
    for (const t of SEAM_STITCHES) expect(Math.hypot(t.x2 - t.x1, t.y2 - t.y1)).toBeCloseTo(5, 0);
    // everything is done within its stage, both crafters included
    const len = (k) => (at(ORDER[ORDER.indexOf(k) + 1]) - at(k)) / 1000;
    const ORDER = STAGES.map(([k]) => k);
    expect(Math.max(...SEAM_STITCHES.map((t) => t.at))).toBeLessThan(len("stitch"));
    expect(Math.max(...MIRRORS.map((m) => m.when)) + 1.2).toBeLessThan(len("mirror"));
    expect(Math.max(...BLOOMS.map((b) => b.when)) + 0.8).toBeLessThan(len("zari"));
    for (const k of ["stitch", "mirror", "zari"]) expect(TRACKS[k].total + RIGHT_LAG).toBeLessThan(len(k));
    // and each stage picks up where the last left her, so she never jumps
    for (const [from, to] of [["stitch", "mirror"], ["mirror", "zari"]]) {
      expect(TRACKS[to].near[0]).toBe(TRACKS[from].near[TRACKS[from].near.length - 1]);
      expect(TRACKS[to].hand.x[0]).toBe(TRACKS[from].hand.x[TRACKS[from].hand.x.length - 1]);
    }
    for (const t of Object.values(TRACKS)) {
      expect(t.times[0]).toBe(0);
      expect(t.times[t.times.length - 1]).toBeLessThan(1);
      expect(t.near).toHaveLength(t.times.length);
    }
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
