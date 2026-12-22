import { act, render, screen, within } from "@testing-library/react";
import { useReducedMotion } from "framer-motion";
import { FRIEZE, PIECES, PotteryScene, STAGES, STROKES, TAGS } from "@/components/site/PotteryScene";

jest.mock("framer-motion", () => ({ ...jest.requireActual("framer-motion"), useReducedMotion: jest.fn(() => false) }));

afterEach(() => {
  jest.useRealTimers();
  useReducedMotion.mockReturnValue(false);
});

const at = (k) => STAGES.find(([s]) => s === k)[1];

describe("the blue pottery picture", () => {
  test("a craftsman paints a vase, carries it to the kiln, fires it, and out comes a collection", () => {
    jest.useFakeTimers();
    const { unmount } = render(<PotteryScene className="w-full" />);
    const fig = screen.getByTestId("pottery-scene");
    expect(fig).toHaveClass("w-full");
    expect(screen.getByRole("img", { name: /Rajasthani craftsman in a pagadi painting a Jaipur blue pottery vase and firing it in a kiln, from which comes a collection of blue pottery/ })).toBeInTheDocument();

    // painting at the wheel, with the kiln waiting beside him
    expect(fig).toHaveAttribute("data-stage", "paint");
    for (const id of ["craftsman", "painting-arm", "wheel", "kiln", "kiln-door", "carrier", "vase"]) expect(screen.getByTestId(id)).toBeInTheDocument();
    for (const s of STROKES) expect(screen.getByTestId(`stroke-${s.k}`)).toBeInTheDocument();
    expect(screen.queryByTestId("piece-surahi")).toBeNull();
    // he is Rajasthani at the wheel and on the walk to the kiln alike: a pagadi and a moustache
    for (const id of ["craftsman", "carrier"]) {
      expect(within(screen.getByTestId(id)).getByTestId("pagadi")).toBeInTheDocument();
      expect(within(screen.getByTestId(id)).getByTestId("moustache")).toBeInTheDocument();
    }

    // then he carries it to the kiln, it fires, and the kiln opens
    act(() => jest.advanceTimersByTime(at("carry")));
    expect(fig).toHaveAttribute("data-stage", "carry");
    act(() => jest.advanceTimersByTime(at("fire") - at("carry")));
    expect(fig).toHaveAttribute("data-stage", "fire");
    expect(screen.queryByTestId("piece-surahi")).toBeNull();
    act(() => jest.advanceTimersByTime(at("reveal") - at("fire")));
    expect(fig).toHaveAttribute("data-stage", "reveal");

    // every piece of the collection is out, each named on its own leader line
    for (const p of PIECES) expect(screen.getByTestId(`piece-${p.k}`)).toBeInTheDocument();
    for (const t of TAGS) expect(screen.getByTestId(`tag-${t.k}`)).toHaveTextContent(t.name);
    unmount();
  });

  test("the stages run in order, every piece has a name, and the frieze repeats evenly", () => {
    expect(STAGES.map(([k]) => k)).toEqual(["paint", "carry", "fire", "reveal"]);
    for (let i = 1; i < STAGES.length; i++) expect(STAGES[i][1]).toBeGreaterThan(STAGES[i - 1][1]);
    expect(TAGS.map((t) => t.k).sort()).toEqual(PIECES.map((p) => p.k).sort());
    for (let i = 1; i < FRIEZE.length; i++) expect(FRIEZE[i] - FRIEZE[i - 1]).toBe(64);
  });

  test("with reduced motion it is simply the finished collection, without the workshop", () => {
    useReducedMotion.mockReturnValue(true);
    render(<PotteryScene />);
    expect(screen.getByTestId("pottery-scene")).toHaveAttribute("data-stage", "reveal");
    expect(screen.getAllByTestId(/^piece-/)).toHaveLength(PIECES.length);
    expect(screen.getAllByTestId(/^tag-/)).toHaveLength(TAGS.length);
    expect(screen.queryByTestId("craftsman")).toBeNull();
    expect(screen.queryByTestId("kiln")).toBeNull();
  });
});
