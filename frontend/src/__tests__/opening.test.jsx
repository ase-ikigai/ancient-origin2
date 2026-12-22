import { act, screen } from "@testing-library/react";
import { renderAt } from "@/test-utils/render";
import { BrandProvider } from "@/context/BrandContext";
import { ModeProvider } from "@/context/ModeContext";
import { REST } from "@/lib/useOpening";
import Store from "@/pages/Store";

jest.mock("@/lib/api", () => require("@/test-utils/mockApi").apiModule());
const { server } = require("@/test-utils/mockApi");

const home = async (theme) => {
  localStorage.setItem("ao_brand", JSON.stringify({ theme }));
  server.routes["GET /products"] = [];
  const view = renderAt(<BrandProvider><ModeProvider><Store /></ModeProvider></BrandProvider>, { route: "/store" });
  await act(async () => {});
  return view;
};
const stage = () => screen.getByTestId("pottery-scene").dataset.stage;

afterEach(() => jest.restoreAllMocks());

test("the opening plays once, then stays finished for two hours", async () => {
  const now = jest.spyOn(Date, "now").mockReturnValue(1e12);
  let view = await home("default");
  expect(stage()).toBe("paint");
  view.unmount();
  now.mockReturnValue(1e12 + REST - 1);
  view = await home("default");
  expect(stage()).toBe("reveal");
  view.unmount();
  // Visits in between don't put off the next time
  now.mockReturnValue(1e12 + REST);
  await home("default");
  expect(stage()).toBe("paint");
});

test("a new theme gets its own first showing, and a damaged note is ignored", async () => {
  localStorage.setItem("ao_opening", "{");
  const view = await home("default");
  expect(stage()).toBe("paint");
  view.unmount();
  for (const [theme, id] of [["handicrafts", "sujani-scene"], ["blockprint", "workshop-scene"], ["fun", "hero-scene"], ["handwork", "handwork-art"], ["christmas", "christmas-hero"], ["festive", "festive-hero"]]) {
    const v = await home(theme);
    expect(screen.getByTestId(id)).toBeInTheDocument();
    v.unmount();
  }
  expect(Object.keys(JSON.parse(localStorage.getItem("ao_opening")))).toEqual(["default", "handicrafts", "blockprint", "fun", "handwork", "christmas", "festive"]);
});
