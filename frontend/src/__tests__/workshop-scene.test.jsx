import { render, screen } from "@testing-library/react";
import { useReducedMotion } from "framer-motion";
import { DRYING, MOVES, POTS, POT_WIDTH, STAMPS, WorkshopScene } from "@/components/site/WorkshopScene";

jest.mock("framer-motion", () => ({ ...jest.requireActual("framer-motion"), useReducedMotion: jest.fn(() => false) }));

describe("the block-printing workshop", () => {
  test("sarees dry on the line, blocks wait on the shelf and a printer stamps the saree on the table", () => {
    render(<WorkshopScene className="w-full" />);
    expect(screen.getByRole("img", { name: /block-printing workshop: printed sarees drying on a line, carved blocks on a shelf, mud dye pots, and a Rajasthani printer in a pagadi stamping a saree/ })).toHaveClass("w-full");
    for (const d of DRYING) expect(screen.getByTestId(`drying-${d.k}`)).toBeInTheDocument();
    expect(screen.getAllByTestId("block")).toHaveLength(5);
    expect(screen.getByTestId("printer")).toBeInTheDocument();
    expect(screen.getByTestId("stamp")).toBeInTheDocument();
    expect(screen.getAllByTestId("new-print")).toHaveLength(STAMPS.length);
  });

  test("the printer is Rajasthani, like the potter: a pagadi and a moustache", () => {
    render(<WorkshopScene />);
    const printer = screen.getByTestId("printer");
    for (const part of ["pagadi", "moustache"]) expect(printer).toContainElement(screen.getByTestId(part));
  });

  test("every mud pot stands clear of the others, the table's legs and the stitched frame", () => {
    render(<WorkshopScene />);
    const spans = [...POTS.map((p) => [p.x - (POT_WIDTH / 2) * p.s, p.x + (POT_WIDTH / 2) * p.s]), [40, 54], [586, 600]].sort((a, b) => a[0] - b[0]);
    for (const p of POTS) expect(screen.getByTestId(`pot-${p.k}`)).toBeInTheDocument();
    for (let i = 1; i < spans.length; i++) expect(spans[i][0]).toBeGreaterThan(spans[i - 1][1]);
    expect(spans[spans.length - 1][1]).toBeLessThan(710);
  });

  test("the printer moves along the table and presses the block down once for every print", () => {
    expect(MOVES.x).toHaveLength(MOVES.y.length);
    expect(MOVES.times[0]).toBe(0);
    expect(MOVES.times[MOVES.times.length - 1]).toBe(1);
    for (let i = 1; i < MOVES.times.length; i++) expect(MOVES.times[i]).toBeGreaterThan(MOVES.times[i - 1]);
    expect(MOVES.y.filter((y) => y > 0)).toHaveLength(STAMPS.length);
    expect(new Set(MOVES.x).size).toBe(STAMPS.length);
    expect(MOVES.last).toBe(MOVES.x[MOVES.x.length - 1]);
  });

  test("with reduced motion it is simply drawn finished, the printer at the last print", () => {
    useReducedMotion.mockReturnValue(true);
    render(<WorkshopScene />);
    expect(screen.getAllByTestId("new-print")).toHaveLength(STAMPS.length);
    expect(screen.getByTestId("printer").getAttribute("style") || "").not.toMatch(/opacity: 0/);
  });
});
