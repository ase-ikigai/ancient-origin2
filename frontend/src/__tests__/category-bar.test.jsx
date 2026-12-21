import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderAt, CATS } from "@/test-utils/render";
import { CategoryBar } from "@/components/site/CategoryBar";
import { Logo } from "@/components/site/Logo";

jest.mock("@/lib/api", () => require("@/test-utils/mockApi").apiModule());
const { server } = require("@/test-utils/mockApi");

const loc = () => screen.getByTestId("location").textContent;
const bar = (route = "/store", cats = CATS) => {
  server.routes["GET /categories"] = cats;
  return renderAt(<CategoryBar />, { route });
};

test("shows every top-level category in a row", async () => {
  bar();
  const row = await screen.findByRole("navigation", { name: "Categories" });
  expect(within(row).getAllByRole("button").map((b) => b.textContent)).toEqual(["Handloom/Textiles", "Jewellery", "Blue Art Pottery", "Wooden handicrafts"]);
  expect(screen.queryByTestId("category-panel")).toBeNull();
});

test("a click opens the panel, grouping types under their subcategory, and a pick goes to that shelf", async () => {
  const u = userEvent.setup();
  bar();
  await u.click(await screen.findByTestId("bar-cat-tex"));
  expect(screen.getByTestId("bar-cat-tex")).toHaveAttribute("aria-expanded", "true");
  const panel = screen.getByTestId("category-panel");
  expect(within(panel).getByTestId("panel-all")).toHaveTextContent("Everything in Handloom/Textiles");
  expect(within(panel).getByTestId("panel-cat-sarees")).toHaveTextContent("Sarees");
  expect(within(panel).getByTestId("panel-cat-jamdani")).toHaveAttribute("href", "/store?category=jamdani#collection");
  await u.click(within(panel).getByTestId("panel-cat-banaras"));
  expect(loc()).toBe("/store?category=banaras#collection");
  await waitFor(() => expect(screen.queryByTestId("category-panel")).toBeNull());
  // The shelf you're on marks its top-level category
  expect(screen.getByTestId("bar-cat-tex")).toHaveAttribute("aria-current", "true");
});

test("plain subcategories are simple links, and a childless category offers just itself", async () => {
  const u = userEvent.setup();
  bar();
  await u.click(await screen.findByTestId("bar-cat-jewel"));
  expect(screen.getByTestId("panel-cat-earrings")).toHaveAttribute("href", "/store?category=earrings#collection");
  await u.click(screen.getByTestId("bar-cat-wood"));
  expect(screen.getByTestId("panel-all")).toHaveTextContent("Everything in Wooden handicrafts");
  expect(screen.queryByTestId("panel-cat-earrings")).toBeNull();
  await u.click(screen.getByTestId("panel-all"));
  expect(loc()).toBe("/store?category=wood#collection");
});

test("a second click closes it, and Escape closes it and returns focus", async () => {
  const u = userEvent.setup();
  bar();
  await u.click(await screen.findByTestId("bar-cat-pottery"));
  await u.click(screen.getByTestId("bar-cat-pottery"));
  expect(screen.getByTestId("bar-cat-pottery")).toHaveAttribute("aria-expanded", "false");
  await u.click(screen.getByTestId("bar-cat-pottery"));
  await u.keyboard("{Escape}");
  expect(screen.getByTestId("bar-cat-pottery")).toHaveAttribute("aria-expanded", "false");
  expect(screen.getByTestId("bar-cat-pottery")).toHaveFocus();
  await u.keyboard("{Escape}");
  await waitFor(() => expect(screen.queryByTestId("category-panel")).toBeNull());
});

test("pointing opens it, a click right after keeps it open, and leaving closes it", async () => {
  jest.useFakeTimers();
  try {
    bar();
    await act(async () => { await Promise.resolve(); });
    const tex = screen.getByTestId("bar-cat-tex");
    fireEvent.mouseEnter(tex);
    act(() => jest.advanceTimersByTime(150));
    expect(screen.getByTestId("category-panel")).toBeInTheDocument();
    fireEvent.click(tex);
    expect(tex).toHaveAttribute("aria-expanded", "true");
    // Moving from the bar into the panel doesn't close it
    fireEvent.mouseLeave(screen.getByTestId("category-bar"));
    fireEvent.mouseEnter(screen.getByTestId("category-panel"));
    act(() => jest.advanceTimersByTime(300));
    expect(tex).toHaveAttribute("aria-expanded", "true");
    fireEvent.mouseLeave(screen.getByTestId("category-bar"));
    act(() => jest.advanceTimersByTime(300));
    expect(tex).toHaveAttribute("aria-expanded", "false");
  } finally {
    jest.useRealTimers();
  }
});

test("an unknown category in the address marks nothing, and an empty tree shows no bar", async () => {
  const { unmount } = bar("/store?category=gone");
  expect(await screen.findByTestId("bar-cat-tex")).not.toHaveAttribute("aria-current");
  unmount();
  bar("/store", []);
  await act(async () => { await Promise.resolve(); });
  expect(screen.queryByTestId("category-bar")).toBeNull();
});

test("the header carries the company's name", () => {
  renderAt(<Logo />);
  expect(screen.getByTestId("nav-logo")).toHaveTextContent("THE ANCIENT ORIGINS");
});
