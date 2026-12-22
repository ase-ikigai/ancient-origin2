import { render, screen, within } from "@testing-library/react";
import { useReducedMotion } from "framer-motion";
import { CORNERS, HandworkArt, PAINTED, STAMPS } from "@/components/site/HandworkArt";

jest.mock("framer-motion", () => ({ ...jest.requireActual("framer-motion"), useReducedMotion: jest.fn(() => false) }));
afterEach(() => useReducedMotion.mockReturnValue(false));

const hidden = (el) => el.getAttribute("opacity") === "0" || el.style.opacity === "0";

describe("the artisans' table", () => {
  test("has a pair of hands at a different craft in every corner, and no words of its own", () => {
    const { container } = render(<HandworkArt />);
    expect(screen.getByRole("img", { name: /block printing cotton, embroidering a lotus in a hoop, painting a blue pottery plate and shaping a clay pot/ })).toBeInTheDocument();
    expect(CORNERS.map((c) => c.k)).toEqual(["print", "embroider", "paint", "throw"]);
    expect(new Set(CORNERS.map((c) => c.at)).size).toBe(4);
    for (const { k } of CORNERS) expect(within(screen.getByTestId(`corner-${k}`)).getByTestId(`hands-${k}`)).toBeInTheDocument();
    expect(container.querySelectorAll("text")).toHaveLength(0);
  });

  test("the new prints wait for the block, and the last petals for the brush", () => {
    render(<HandworkArt />);
    expect(screen.getAllByTestId("hand-print").filter(hidden)).toHaveLength(STAMPS.length);
    expect(screen.getAllByTestId("hand-petal").filter(hidden)).toHaveLength(PAINTED);
    expect(screen.getByTestId("hand-thread")).toBeInTheDocument();
  });

  test("the painter holds the plate with four fingers and the brush with finger and thumb, one nail to each", () => {
    render(<HandworkArt />);
    for (const [hand, n] of [["hand-holding", 4], ["hand-painting", 2]]) {
      const fingers = within(screen.getByTestId(hand)).getAllByTestId("painter-finger");
      expect(fingers).toHaveLength(n);
      for (const f of fingers) expect(within(f).getAllByTestId("painter-nail")).toHaveLength(1);
    }
  });

  test("with reduced motion the work is simply done", () => {
    useReducedMotion.mockReturnValue(true);
    render(<HandworkArt />);
    expect([...screen.getAllByTestId("hand-print"), ...screen.getAllByTestId("hand-petal")].filter(hidden)).toHaveLength(0);
  });
});
