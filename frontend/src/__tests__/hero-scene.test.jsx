import { render, screen, within } from "@testing-library/react";
import { useReducedMotion } from "framer-motion";
import { HeroScene, ITEMS, MALA, SPILL } from "@/components/site/HeroScene";

jest.mock("framer-motion", () => ({ ...jest.requireActual("framer-motion"), useReducedMotion: jest.fn(() => false) }));

describe("the shop's opening picture", () => {
  test("an open drawer holds every piece in its compartment, with flowers spilling over the front", () => {
    render(<HeroScene className="w-full" />);
    const scene = screen.getByRole("img", { name: /open jewellery drawer holding jhumkas, a nath, bangles, bowls of kumkum and haldi, a pearl mala and rings/ });
    expect(scene).toHaveClass("w-full");
    const drawer = screen.getByTestId("hero-drawer");
    for (const it of ITEMS) expect(within(drawer).getByTestId(`hero-item-${it.k}`)).toBeInTheDocument();
    expect(ITEMS.map((i) => i.k)).toEqual(["jhumka-1", "jhumka-2", "nath", "bangles", "kumkum", "haldi", "mala", "ring-1", "ring-2"]);
    expect(screen.getAllByTestId("hero-flower")).toHaveLength(SPILL.length);
    // the velvet takes the look's colour
    expect(drawer.querySelectorAll(".hs-velvet")).toHaveLength(1);
    expect(drawer.querySelectorAll(".hs-velvet-deep")).toHaveLength(2);
  });

  test("the pearls of the mala lie bead against bead in a widening coil", () => {
    expect(MALA.length).toBeGreaterThan(40);
    const dist = ([ax, ay], [bx, by]) => Math.hypot(ax - bx, ay - by);
    for (let i = 1; i < MALA.length; i++) expect(dist(MALA[i - 1], MALA[i])).toBeGreaterThan(7.5);
    const radius = ([x, y]) => Math.hypot(x, y);
    expect(radius(MALA[MALA.length - 1])).toBeGreaterThan(radius(MALA[0]) * 4);
  });

  test("with reduced motion it is simply drawn finished", () => {
    useReducedMotion.mockReturnValue(true);
    render(<HeroScene />);
    expect(screen.getByTestId("hero-drawer").getAttribute("style") || "").not.toMatch(/translateY\(-170px\)/);
    expect(screen.getByTestId("hero-item-mala").getAttribute("style") || "").not.toMatch(/opacity: 0/);
  });
});
