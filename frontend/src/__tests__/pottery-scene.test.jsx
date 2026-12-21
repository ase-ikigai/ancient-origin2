import { act, render, screen } from "@testing-library/react";
import { useReducedMotion } from "framer-motion";
import { FRIEZE, MAKE_MS, NOTES, PotteryScene, STROKES } from "@/components/site/PotteryScene";

jest.mock("framer-motion", () => ({ ...jest.requireActual("framer-motion"), useReducedMotion: jest.fn(() => false) }));

afterEach(() => {
  jest.useRealTimers();
  useReducedMotion.mockReturnValue(false);
});

describe("the blue pottery picture", () => {
  test("a craftsman paints the vase on a turntable, then it becomes a labelled study", () => {
    jest.useFakeTimers();
    const { unmount } = render(<PotteryScene className="w-full" />);
    const fig = screen.getByTestId("pottery-scene");
    expect(fig).toHaveClass("w-full");
    expect(screen.getByRole("img", { name: /craftsman painting a Jaipur blue pottery vase on a turntable, which becomes a study of the vase/ })).toBeInTheDocument();

    // while he paints: the craftsman, his brush arm, the wheel and every stroke, but no labels yet
    expect(fig).toHaveAttribute("data-stage", "making");
    expect(screen.getByTestId("craftsman")).toBeInTheDocument();
    expect(screen.getByTestId("painting-arm")).toBeInTheDocument();
    expect(screen.getByTestId("wheel")).toBeInTheDocument();
    for (const s of STROKES) expect(screen.getByTestId(`stroke-${s.k}`)).toBeInTheDocument();
    expect(screen.queryByTestId("note-01")).toBeNull();
    expect(screen.queryByTestId("pottery-notes")).toBeNull();

    // then the study: a numbered label on each leader line, and the same labels listed for phones
    act(() => jest.advanceTimersByTime(MAKE_MS));
    expect(fig).toHaveAttribute("data-stage", "study");
    for (const n of NOTES) expect(screen.getByTestId(`note-${n.n}`)).toHaveTextContent(n.title);
    const list = screen.getByTestId("pottery-notes");
    expect(list.querySelectorAll("li")).toHaveLength(NOTES.length);
    expect(list).toHaveTextContent("HAND-PAINTED");
    unmount();
  });

  test("the notes are short labels, three each side, and the frieze repeats evenly", () => {
    expect(NOTES.filter((n) => n.side === "left")).toHaveLength(3);
    expect(NOTES.filter((n) => n.side === "right")).toHaveLength(3);
    for (const n of NOTES) expect(Object.keys(n).sort()).toEqual(["at", "n", "side", "title", "y"]);
    for (let i = 1; i < FRIEZE.length; i++) expect(FRIEZE[i] - FRIEZE[i - 1]).toBe(64);
  });

  test("with reduced motion it is simply drawn as the finished study", () => {
    useReducedMotion.mockReturnValue(true);
    render(<PotteryScene />);
    expect(screen.getByTestId("pottery-scene")).toHaveAttribute("data-stage", "study");
    expect(screen.getAllByTestId(/^note-/)).toHaveLength(NOTES.length);
  });
});
