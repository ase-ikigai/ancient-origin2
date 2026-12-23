import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { renderAt, signIn, CATS } from "@/test-utils/render";
import { BrandProvider, DEFAULT_BRAND, EVERY, useBrand } from "@/context/BrandContext";
import { Logo } from "@/components/site/Logo";
import AdminPortal from "@/pages/AdminPortal";
import Legal from "@/pages/Legal";
import QrSticker from "@/pages/QrSticker";
import Store from "@/pages/Store";
import { ModeProvider } from "@/context/ModeContext";

jest.mock("@/lib/api", () => require("@/test-utils/mockApi").apiModule());
const { server, fail, called } = require("@/test-utils/mockApi");

const RANG = { ...DEFAULT_BRAND, name: "Rang Crafts", tagline: "Made by hand", logo_url: "/api/uploads/rang.png", email: "hello@example.com", phone: "+91 98450 00000", address: "Sample Road\nJaipur" };
const at = (ui, route = "/") => renderAt(<BrandProvider>{ui}</BrandProvider>, { route });

function admin(brand = DEFAULT_BRAND) {
  signIn("admin");
  Object.assign(server.routes, { "GET /brand": brand, "GET /orders": [], "GET /orders/unread": { count: 0 }, "GET /activity": [], "GET /portal/products": [], "GET /categories": CATS });
}

test("the owner changes the name, line, logo and contact details, and the shop follows at once", async () => {
  admin();
  server.routes["POST /upload"] = { url: "/api/uploads/rang.png" };
  server.routes["PATCH /admin/brand"] = (req) => ({ ...DEFAULT_BRAND, ...req.body });
  const u = userEvent.setup();
  at(<AdminPortal />, "/admin");
  await u.click(await screen.findByTestId("portal-tab-company"));
  expect(screen.getByTestId("company-save")).toBeDisabled();
  await u.clear(screen.getByTestId("company-name"));
  expect(screen.getByTestId("company-save")).toBeDisabled();
  await u.type(screen.getByTestId("company-name"), "Rang Crafts");
  await u.clear(screen.getByTestId("company-tagline"));
  await u.type(screen.getByTestId("company-email"), "hello@example.com");
  await u.type(screen.getByTestId("company-phone"), "98450");
  await u.type(screen.getByTestId("company-address"), "Jaipur");
  await u.click(screen.getByTestId("company-logo-upload"));
  await u.upload(screen.getByTestId("company-logo-file"), []);
  await u.upload(screen.getByTestId("company-logo-file"), new File(["x"], "rang.png", { type: "image/png" }));
  await screen.findByTestId("company-logo-reset");
  // Nothing outside the form changes until it's saved
  expect(screen.getByTestId("nav-logo")).toHaveTextContent("THE ANCIENT ORIGINS");
  await u.click(screen.getByTestId("company-save"));
  await waitFor(() => expect(screen.getByTestId("nav-logo")).toHaveTextContent("RANG CRAFTS"));
  expect(called("PATCH", "/admin/brand")[0].body).toEqual({ name: "Rang Crafts", tagline: "", email: "hello@example.com", phone: "98450", address: "Jaipur", logo_url: "/api/uploads/rang.png" });
  expect(within(screen.getByTestId("nav-logo")).getByTestId("custom-logo")).toHaveAttribute("src", "/api/uploads/rang.png");
  expect(document.title).toBe("Rang Crafts");
  await u.click(screen.getByTestId("company-logo-reset"));
  expect(within(screen.getByTestId("company-editor")).queryByTestId("custom-logo")).toBeNull();
});

test("the theme is saved by itself, leaving the name and logo alone", async () => {
  admin(RANG);
  server.routes["PATCH /admin/brand"] = (req) => ({ ...RANG, ...req.body });
  const u = userEvent.setup();
  at(<AdminPortal />, "/admin?view=company");
  await waitFor(() => expect(screen.getByTestId("company-name")).toHaveValue("Rang Crafts"));
  expect(screen.getByTestId("theme-default")).toHaveAttribute("aria-checked", "true");
  expect(screen.getByTestId("theme-save")).toBeDisabled();
  await u.type(screen.getByTestId("company-name"), "!"); // typed, but not saved
  expect(screen.queryByTestId("theme-waiting")).toBeNull();
  await u.click(screen.getByTestId("theme-festive"));
  // Picking one isn't saving it, and the page says so beside the button
  expect(screen.getByTestId("theme-waiting")).toHaveTextContent("Festive isn't saved yet. Shoppers still see Default.");
  await u.click(screen.getByTestId("theme-save"));
  await waitFor(() => expect(screen.getByTestId("theme-save")).toBeDisabled());
  expect(called("PATCH", "/admin/brand").map((c) => c.body)).toEqual([{ theme: "festive" }]);
  expect(screen.getByTestId("theme-festive")).toHaveAttribute("aria-checked", "true");
  // What was being typed in the other section is still there, for its own button
  expect(screen.getByTestId("company-name")).toHaveValue("Rang Crafts!");
  await u.click(screen.getByTestId("company-save"));
  await waitFor(() => expect(called("PATCH", "/admin/brand")[1]?.body).toEqual({ name: "Rang Crafts!" }));
});

describe("a page left open on a phone", () => {
  const root = document.documentElement;
  const hide = (hidden) => { Object.defineProperty(document, "hidden", { configurable: true, value: hidden }); document.dispatchEvent(new Event("visibilitychange")); };
  const wears = (theme) => { server.routes["GET /brand"] = { ...DEFAULT_BRAND, theme }; };
  const later = () => act(async () => { jest.advanceTimersByTime(EVERY); });
  const asked = () => called("GET", "/brand").length;
  let save;
  const Saver = () => { save = useBrand().setBrand; return null; };
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => { hide(false); jest.useRealTimers(); });

  test("takes on a new theme by itself, and at once when someone comes back to it", async () => {
    wears("christmas");
    const { unmount } = render(<BrandProvider><ModeProvider><p>shop</p></ModeProvider></BrandProvider>);
    await act(async () => {});
    expect(root.dataset.mode).toBe("christmas");
    wears("festive");
    await later();
    expect(root.dataset.mode).toBe("festive");
    // Out of sight it doesn't ask
    act(() => hide(true));
    wears("fun");
    const before = asked();
    await later();
    expect(asked()).toBe(before);
    await act(async () => hide(false));
    expect(root.dataset.mode).toBe("fun");
    // A dropped connection leaves the look as it is
    server.routes["GET /brand"] = fail("down", 500);
    await later();
    expect(root.dataset.mode).toBe("fun");
    unmount();
    const done = asked();
    await later();
    expect(asked()).toBe(done);
  });

  test("an answer from before the owner saved doesn't undo what they saved", async () => {
    wears("christmas");
    render(<BrandProvider><ModeProvider><Saver /></ModeProvider></BrandProvider>);
    await act(async () => {});
    let answer;
    server.routes["GET /brand"] = () => new Promise((ok) => { answer = ok; });
    await later();
    act(() => save({ ...DEFAULT_BRAND, theme: "fun" }));
    await act(async () => answer({ ...DEFAULT_BRAND, theme: "christmas" }));
    expect(root.dataset.mode).toBe("fun");
  });
});

test("refusals keep what was typed", async () => {
  admin(RANG);
  server.routes["POST /upload"] = fail("Too big");
  server.routes["PATCH /admin/brand"] = fail("Enter a valid email address", 422);
  const u = userEvent.setup();
  at(<AdminPortal />, "/admin?view=company");
  await waitFor(() => expect(screen.getByTestId("company-name")).toHaveValue("Rang Crafts"));
  await u.upload(screen.getByTestId("company-logo-file"), new File(["x"], "a.png", { type: "image/png" }));
  await waitFor(() => expect(screen.getByTestId("company-logo-upload")).toBeEnabled());
  await u.type(screen.getByTestId("company-name"), "!");
  await u.click(screen.getByTestId("company-save"));
  await waitFor(() => expect(called("PATCH", "/admin/brand")[0].body).toEqual({ name: "Rang Crafts!" }));
  await waitFor(() => expect(screen.getByTestId("company-save")).toBeEnabled());
  expect(screen.getByTestId("company-name")).toHaveValue("Rang Crafts!");
});

test("the shop's opening words, footer and help page use the company's details", async () => {
  Object.assign(server.routes, { "GET /brand": RANG, "GET /products": [], "GET /origins": [], "GET /categories": CATS });
  const { unmount } = at(<ModeProvider><Store /></ModeProvider>, "/store");
  await waitFor(() => expect(screen.getByTestId("hero-title")).toHaveTextContent(/^Made by hand$/));
  const footer = screen.getByTestId("site-footer");
  expect(footer).toHaveTextContent("Rang Crafts. Handwoven");
  expect(within(footer).getByText("+91 98450 00000")).toHaveAttribute("href", "tel:+919845000000");
  unmount();
  at(<Legal page="help" />);
  expect((await screen.findAllByText("hello@example.com"))[0]).toHaveAttribute("href", "mailto:hello@example.com");
  expect(screen.queryByText(/placeholder/)).toBeNull();
});

test("QR stickers carry the uploaded logo and name", async () => {
  server.routes["GET /brand"] = RANG;
  at(<QrSticker />);
  expect((await screen.findAllByTestId("custom-logo")).length).toBeGreaterThan(0);
  expect(screen.getAllByText("RANG CRAFTS").length).toBeGreaterThan(0);
});

test("the name last seen shows straight away, damaged storage is ignored, and long names wrap", () => {
  const show = () => render(<BrandProvider><MemoryRouter><Logo stack /></MemoryRouter></BrandProvider>);
  localStorage.setItem("ao_brand", JSON.stringify({ name: "The Rajasthan Handicrafts Company", tagline: "" }));
  const first = show();
  expect(screen.getByTestId("nav-logo")).toHaveTextContent("THE RAJASTHAN HANDICRAFTS COMPANY");
  expect(screen.getByText(/THE RAJASTHAN/)).not.toHaveClass("whitespace-nowrap");
  expect(screen.queryByTestId("tagline")).toBeNull();
  first.unmount();
  localStorage.setItem("ao_brand", "{oops");
  show();
  expect(screen.getByTestId("nav-logo")).toHaveTextContent("THE ANCIENT ORIGINS");
});
