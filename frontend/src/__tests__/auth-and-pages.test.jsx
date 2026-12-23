import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderAt, product, signIn, USERS } from "@/test-utils/render";
import App from "@/App";
import AuthPage from "@/pages/AuthPage";
import { strong } from "@/lib/password";
import Login from "@/pages/Login";
import PreLanding from "@/pages/PreLanding";
import Landing from "@/pages/Landing";
import Checkout from "@/pages/Checkout";
import Legal from "@/pages/Legal";
import { PRIVACY } from "@/content/privacy";
import { TERMS } from "@/content/terms";
import Special from "@/pages/Special";
import QrSticker from "@/pages/QrSticker";

jest.mock("@/lib/api", () => require("@/test-utils/mockApi").apiModule());
const { server, fail, called } = require("@/test-utils/mockApi");
const loc = () => screen.getByTestId("location").textContent;
const session = (role) => ({ token: `t-${role}`, user: USERS[role] });

describe("sign-up and log-in page", () => {
  const user = () => userEvent.setup();

  test("a new customer signs up and goes back to their checkout", async () => {
    server.routes["POST /auth/register"] = session("customer");
    const u = user();
    renderAt(<AuthPage />, { route: "/account?mode=signup&next=/checkout" });
    expect(screen.getByText(/Create an account to keep your orders in one place/)).toBeInTheDocument();
    await u.type(screen.getByTestId("auth-name"), "Asha");
    await u.type(screen.getByTestId("auth-email"), "asha@example.com");
    await u.type(screen.getByTestId("auth-password"), "short");
    await u.type(screen.getByTestId("auth-confirm"), "short");
    await u.click(screen.getByTestId("auth-submit"));
    expect(screen.getByTestId("auth-error")).toHaveTextContent("at least 8 characters");
    // Digits alone aren't enough: a letter or a symbol is compulsory
    await u.clear(screen.getByTestId("auth-password"));
    await u.type(screen.getByTestId("auth-password"), "1234567890");
    await u.click(screen.getByTestId("auth-submit"));
    expect(screen.getByTestId("auth-error")).toHaveTextContent("a number and a letter or symbol");
    expect(called("POST", "/auth/register")).toHaveLength(0);
    await u.clear(screen.getByTestId("auth-password"));
    await u.type(screen.getByTestId("auth-password"), "secret123");
    await u.click(screen.getByTestId("auth-submit"));
    expect(screen.getByTestId("auth-error")).toHaveTextContent("don't match");
    await u.clear(screen.getByTestId("auth-confirm"));
    await u.type(screen.getByTestId("auth-confirm"), "secret123");
    await u.click(screen.getByTestId("auth-submit"));
    expect(screen.getByTestId("auth-error")).toHaveTextContent("Please agree");
    await u.click(screen.getAllByLabelText("Show password")[0]);
    await u.click(screen.getByLabelText("Hide password"));
    await u.click(screen.getByTestId("auth-agree"));
    await u.click(screen.getByTestId("auth-submit"));
    await waitFor(() => expect(loc()).toBe("/checkout"));
  });

  test.each([["1234567!", true], ["abcdefg1", true], ["12345678", false], ["1234 5678", false], ["abcdefgh", false], ["a1", false]])("password %s is strong: %s", (p, ok) => {
    expect(strong(p)).toBe(ok);
  });

  test("signing up without a destination opens the shop", async () => {
    server.routes["POST /auth/register"] = session("customer");
    const u = user();
    renderAt(<AuthPage />, { route: "/account?mode=signup" });
    await u.type(screen.getByTestId("auth-name"), "Asha");
    await u.type(screen.getByTestId("auth-email"), "asha@example.com");
    await u.type(screen.getByTestId("auth-password"), "secret123");
    await u.type(screen.getByTestId("auth-confirm"), "secret123");
    await u.click(screen.getByTestId("auth-agree"));
    await u.click(screen.getByTestId("auth-submit"));
    await waitFor(() => expect(loc()).toBe("/store"));
  });

  test("a taken email offers to log in instead, keeping where they were going", async () => {
    server.routes["POST /auth/register"] = fail("This email already has an account. Log in instead.", 409);
    const u = user();
    localStorage.setItem("ao_story_seen", "1");
    renderAt(<AuthPage />, { route: "/account?mode=signup&next=/checkout" });
    await u.type(screen.getByTestId("auth-name"), "Asha");
    await u.type(screen.getByTestId("auth-email"), "asha@example.com");
    await u.type(screen.getByTestId("auth-password"), "secret123");
    await u.type(screen.getByTestId("auth-confirm"), "secret123");
    await u.click(screen.getByTestId("auth-agree"));
    await u.click(screen.getByTestId("auth-submit"));
    await u.click(await screen.findByTestId("auth-error-login"));
    expect(await screen.findByText("Welcome back.")).toBeInTheDocument();
    expect(loc()).toBe("/account?next=%2Fcheckout");
    expect(screen.getByTestId("auth-lede")).toHaveTextContent("Log in to finish your order");
  });

  test.each([
    ["customer", "", "/store"],
    ["customer", "&next=/checkout", "/checkout"],
    ["admin", "&next=/checkout", "/admin"],
  ])("log-in sends a %s (%s) to %s", async (role, next, to) => {
    server.routes["POST /auth/login"] = session(role);
    const u = user();
    renderAt(<AuthPage />, { route: `/account?mode=login${next}` });
    await u.type(screen.getByTestId("auth-email"), "a@b.co");
    await u.type(screen.getByTestId("auth-password"), "secret123");
    await u.click(screen.getByTestId("auth-remember"));
    await u.click(screen.getByTestId("auth-submit"));
    await waitFor(() => expect(loc()).toBe(to));
    expect(called("POST", "/auth/login")[0].body).toEqual({ email: "a@b.co", password: "secret123", role: undefined });
  });

  test("a failed log-in shows why", async () => {
    server.routes["POST /auth/login"] = fail("Invalid email or password", 401);
    const u = user();
    renderAt(<AuthPage />, { route: "/account" });
    await u.type(screen.getByTestId("auth-email"), "a@b.co");
    await u.type(screen.getByTestId("auth-password"), "wrong");
    await u.click(screen.getByTestId("auth-submit"));
    expect(await screen.findByTestId("auth-error")).toHaveTextContent("Invalid email or password");
  });

  test("forgot password: send, resend and go back", async () => {
    server.routes["POST /auth/forgot"] = { ok: true };
    const u = user();
    renderAt(<AuthPage />, { route: "/account" });
    await u.click(screen.getByTestId("auth-forgot-link"));
    // Wait for the log-in form to finish leaving, so typing lands in the new one
    await screen.findByText("Forgot your password?", {}, { timeout: 3000 });
    await waitFor(() => expect(screen.queryByText("Welcome back.")).toBeNull(), { timeout: 3000 });
    await u.type(screen.getByTestId("auth-email"), "asha@example.com");
    await u.click(screen.getByTestId("auth-submit"));
    expect(await screen.findByTestId("reset-sent", {}, { timeout: 3000 })).toHaveTextContent("Check spam");
    expect(screen.getByText(/a link to choose a new password is on its way/)).toBeInTheDocument();
    await u.click(screen.getByText("try again"));
    await u.click(await screen.findByText("Back to log in", {}, { timeout: 3000 }));
    expect(await screen.findByText("Welcome back.")).toBeInTheDocument();
  });

  test("reset password with and without a token", async () => {
    server.routes["POST /auth/reset"] = session("admin");
    const u = user();
    const first = renderAt(<AuthPage initialMode="reset" />, { route: "/reset-password" });
    expect(screen.getByText(/missing its reset code/)).toBeInTheDocument();
    expect(screen.getByTestId("auth-submit")).toBeDisabled();
    first.unmount();
    renderAt(<AuthPage initialMode="reset" />, { route: "/reset-password?token=abc" });
    await u.type(screen.getByTestId("auth-password"), "secret123");
    await u.type(screen.getByTestId("auth-confirm"), "secret123");
    await u.click(screen.getByTestId("auth-submit"));
    await waitFor(() => expect(loc()).toBe("/admin"));
  });

  test("sign-up and log-in are just the form on the look's background, with no photograph", async () => {
    const u = user();
    renderAt(<AuthPage />, { route: "/account?mode=signup" });
    // the only picture left is the logo in the header
    const main = screen.getByTestId("auth-page").querySelector("main");
    expect(main.querySelector("img")).toBeNull();
    expect(main).toHaveClass("justify-center");
    await u.click(screen.getByTestId("auth-switch"));
    expect(await screen.findByText("Welcome back.")).toBeInTheDocument();
    expect(screen.getByTestId("auth-page").querySelector("main img")).toBeNull();
    expect(loc()).toBe("/account");
    await u.click(screen.getByTestId("auth-switch"));
    expect(await screen.findByText("Begin your story.")).toBeInTheDocument();
    expect(loc()).toBe("/account?mode=signup");
  });
});

test("Google sign-in is unavailable until configured", async () => {
  renderAt(<AuthPage />, { route: "/account" });
  await userEvent.click(screen.getByTestId("google-button"));
  expect(screen.getByTestId("google-button")).toHaveTextContent("Google");
});

describe("staff log-in", () => {
  test("a signed-in admin goes straight to the workspace", async () => {
    signIn("admin");
    renderAt(<Login />, { route: "/login" });
    await waitFor(() => expect(loc()).toBe("/admin"));
    expect(screen.queryByTestId("login-form")).toBeNull();
  });

  test("a signed-in shopper still sees the staff form", async () => {
    signIn("customer");
    server.routes["GET /portal/setup"] = { needed: false };
    renderAt(<Login />, { route: "/login" });
    expect(await screen.findByTestId("login-form")).toBeInTheDocument();
  });

  test("claims an empty store", async () => {
    Object.assign(server.routes, { "GET /portal/setup": { needed: true }, "POST /portal/setup": session("admin") });
    const u = userEvent.setup();
    renderAt(<Login />, { route: "/login" });
    expect(screen.getByTestId("login-loading")).toBeInTheDocument();
    await u.type(await screen.findByTestId("setup-name"), "Owner");
    await u.type(screen.getByTestId("setup-email"), "o@x.in");
    await u.type(screen.getByTestId("setup-password"), "12345678");
    await u.type(screen.getByTestId("setup-confirm"), "secret124");
    await u.click(screen.getByTestId("setup-submit"));
    expect(screen.getByTestId("setup-error")).toHaveTextContent("a letter or symbol");
    await u.clear(screen.getByTestId("setup-password"));
    await u.type(screen.getByTestId("setup-password"), "secret123");
    await u.click(screen.getByTestId("setup-submit"));
    expect(screen.getByText("Both passwords need to match.")).toBeInTheDocument();
    await u.clear(screen.getByTestId("setup-confirm"));
    await u.type(screen.getByTestId("setup-confirm"), "secret123");
    await u.click(screen.getByTestId("setup-submit"));
    await waitFor(() => expect(loc()).toBe("/admin"));
  });

  test("a failed claim explains itself", async () => {
    Object.assign(server.routes, { "GET /portal/setup": { needed: true }, "POST /portal/setup": fail("Already claimed", 409) });
    const u = userEvent.setup();
    renderAt(<Login />, { route: "/login" });
    await u.type(await screen.findByTestId("setup-name"), "Owner");
    await u.type(screen.getByTestId("setup-email"), "o@x.in");
    await u.type(screen.getByTestId("setup-password"), "secret123");
    await u.type(screen.getByTestId("setup-confirm"), "secret123");
    await u.click(screen.getByTestId("setup-submit"));
    expect(await screen.findByText("Already claimed")).toBeInTheDocument();
  });

  test("an admin signs in to the workspace", async () => {
    Object.assign(server.routes, { "GET /portal/setup": fail("x"), "POST /auth/login": session("admin") });
    const u = userEvent.setup();
    renderAt(<Login />, { route: "/login" });
    await u.type(await screen.findByTestId("login-email"), "a@b.co");
    await u.type(screen.getByTestId("login-password"), "secret123");
    await u.click(screen.getByTestId("login-submit-button"));
    await waitFor(() => expect(loc()).toBe("/admin"));
    expect(called("POST", "/auth/login")[0].body.role).toBe("admin");
  });

  test("wrong details are shown", async () => {
    Object.assign(server.routes, { "GET /portal/setup": { needed: false }, "POST /auth/login": fail("Invalid email or password", 401) });
    const u = userEvent.setup();
    renderAt(<Login />, { route: "/login" });
    await u.type(await screen.findByTestId("login-email"), "a@b.co");
    await u.type(screen.getByTestId("login-password"), "x");
    await u.click(screen.getByTestId("login-submit-button"));
    expect(await screen.findByTestId("login-error")).toHaveTextContent("Invalid email or password");
  });
});

describe("App routing", () => {
  const visit = (path) => {
    window.history.pushState({}, "", path);
    return render(<App />);
  };

  test("a first-time visitor gets the story, signed in or not", async () => {
    visit("/");
    expect(await screen.findByTestId("pre-landing")).toBeInTheDocument();
    expect(localStorage.getItem("ao_story_seen")).toBe("1");
  });

  test("returning visitors go straight to the shop, no sign-in needed", async () => {
    localStorage.setItem("ao_story_seen", "1");
    Object.assign(server.routes, { "GET /products": [], "GET /origins": [], "GET /categories": [] });
    visit("/");
    expect(await screen.findByTestId("store-page")).toBeInTheDocument();
  });

  test("/account skips straight past for signed-in visitors only", async () => {
    const first = visit("/account");
    expect(await screen.findByText("Welcome back.")).toBeInTheDocument();
    first.unmount();
    signIn("customer");
    Object.assign(server.routes, { "GET /products": [], "GET /origins": [], "GET /categories": [] });
    visit("/account?next=/wishlist");
    await waitFor(() => expect(window.location.pathname).toBe("/wishlist"));
  });

  test("checkout opens on the delivery details for guests, and filled in for customers", async () => {
    localStorage.setItem("ao_cart", JSON.stringify([{ id: "p1", name: "Vase", price: 1000, qty: 1, image_url: "", origin: "" }]));
    const first = visit("/checkout");
    expect(await screen.findByTestId("checkout-form")).toBeInTheDocument();
    expect(window.location.pathname).toBe("/checkout");
    expect(screen.getByTestId("checkout-login")).toHaveAttribute("href", "/account?mode=login&next=/checkout");
    for (const k of ["name", "phone", "email", "address_line1", "address_line2", "address_line3"]) {
      expect(screen.getByTestId(`checkout-${k}`).required).toBe(k !== "address_line2");
      expect(screen.getByTestId(`checkout-${k}`)).toHaveValue("");
    }
    first.unmount();
    signIn("customer");
    visit("/checkout");
    expect((await screen.findByTestId("checkout-email")).value).toMatch(/@/);
    expect(screen.queryByTestId("guest-note")).toBeNull();
  });

  test("portals check the role", async () => {
    signIn("customer");
    Object.assign(server.routes, { "GET /portal/setup": { needed: false } });
    visit("/admin");
    expect(await screen.findByTestId("login-form")).toBeInTheDocument();
  });

  test("an admin reaches the workspace, and unknown paths go home", async () => {
    signIn("admin");
    Object.assign(server.routes, { "GET /orders": [], "GET /orders/unread": { count: 0 }, "GET /portal/products": [] });
    const { unmount } = visit("/admin");
    expect(screen.getByText("Loading…")).toBeInTheDocument();
    expect(await screen.findByTestId("orders-panel")).toBeInTheDocument();
    unmount();
    localStorage.setItem("ao_story_seen", "1");
    visit("/nowhere");
    await waitFor(() => expect(window.location.pathname).toBe("/store"));
  });

  test.each([["/welcome", "/account"], ["/terms", "/terms"], ["/privacy", "/privacy"], ["/exchange", "/exchange"], ["/help", "/help"], ["/who-we-are", "/home"]])("%s renders", async (path, to) => {
    visit(path);
    await waitFor(() => expect(window.location.pathname).toBe(to));
  });
});

describe("the story", () => {
  test("Our story carries the founders' words, with their typos corrected", () => {
    renderAt(<Landing />, { route: "/home" });
    expect(screen.getByText("The Ancient Origins - Just another company?!").tagName).toBe("H1");
    const paras = [...screen.getByTestId("who-we-are-text").children].map((p) => p.textContent);
    expect(paras).toEqual([
      "About 4 months ago, in my dad’s mind sparked an idea that gave birth to this website - “What if, and only if, we could sell Indian traditions to people all over the world, and not only limit it to the common people?” It looked like just another random thought that most people get at 4pm every day. But not this time. We immediately got to work. And after 4 months of hard work came to life an app that was not only a website - a tradition, a lifestyle, an emotion.",
      "The sound of handicrafters somewhere in India, The Ancient Origins brings sarees, blue pottery, earrings, woodwork, leather, handmade textiles and even a chess board right to your doorstep! So, why are you waiting any further? Get ready to immerse yourself into a world that you’ve never seen before, including you, everyday shoppers!",
      "- Chiku, editor.",
    ]);
    expect(screen.getByText("an emotion").tagName).toBe("STRONG");
    expect(screen.getByTestId("landing-page")).not.toHaveTextContent("[placeholder");
    // Nothing points at the page it came from
    expect(document.querySelector('a[href="/who-we-are"]')).toBeNull();
  });

  test("the pre-landing story marks itself seen and can be skipped", async () => {
    renderAt(<PreLanding />, { route: "/intro" });
    expect(localStorage.getItem("ao_story_seen")).toBe("1");
    expect(screen.getByText("Now, the whole of India dances to this creation.")).toBeInTheDocument();
    await userEvent.click(screen.getByTestId("skip-story"));
    expect(loc()).toBe("/store");
  });

  test("the paintings' fit and faded edges are really in the stylesheet", () => {
    renderAt(<PreLanding />, { route: "/intro" });
    const css = require("fs").readFileSync("src/index.css", "utf8");
    for (const [cls, rule] of [["story-frame", "aspect-ratio: 4 / 5"], ["story-feather", "mask-image"]]) {
      expect(document.querySelectorAll(`.${cls}`)).toHaveLength(3);
      expect(css.split(`.${cls} {`)[1].split("}")[0]).toContain(rule);
    }
  });

  test("Our story opens the paintings full screen from a button, and comes back", async () => {
    const { unmount } = renderAt(<Landing />, { route: "/home" });
    expect(screen.queryByTestId("scroll-story")).toBeNull();
    expect(screen.getByTestId("discover-origins")).toHaveTextContent("Discover the origins");
    expect(screen.getByTestId("discover-origins")).toHaveAttribute("href", "/intro?from=story");
    expect(screen.queryByText("What we do")).toBeNull();
    expect(screen.getByTestId("meet-prema")).toHaveTextContent("Meet our brand ambassador, Prema!");
    expect(screen.queryByTestId("journey-map")).toBeNull(); // it follows the opening story instead
    expect(screen.getByTestId("origin-mysore")).toHaveAttribute("href", "/shop?origin=Mysore");
    unmount();
    renderAt(<PreLanding />, { route: "/intro?from=story" });
    await userEvent.click(screen.getByText("Back to our story"));
    expect(loc()).toBe("/home");
  });
});

describe("checkout", () => {
  const fill = async (u) => {
    for (const [k, v] of [["name", "Asha Rao"], ["phone", "9845000000"], ["email", "asha@example.com"], ["address_line1", "Flat 1"], ["address_line2", "Sample Road"], ["address_line3", "Bengaluru 560001"]]) {
      await u.clear(screen.getByTestId(`checkout-${k}`));
      await u.type(screen.getByTestId(`checkout-${k}`), v);
    }
    await u.click(screen.getByTestId("delivery-continue-button"));
  };
  const cart = () => localStorage.setItem("ao_cart", JSON.stringify([{ id: "p1", name: "Vase", price: 1000, qty: 1, image_url: "", origin: "Jaipur" }]));

  test("an empty bag points back to the shop", () => {
    renderAt(<Checkout />, { route: "/checkout" });
    expect(screen.getByTestId("checkout-empty")).toBeInTheDocument();
  });

  test("pay on confirmation, then live tracking", async () => {
    signIn("customer");
    cart();
    Object.assign(server.routes, {
      "POST /payments/preview": [{ method: "later", total: 2000, items: ["Vase"] }],
      "POST /orders": { orders: [{ payment: "pay_later", order_number: "AO-7", total: 2000, product_ids: ["p1"] }] },
      "GET /track/AO-7": { public_status: "Order ready for dispatch", steps: [{ status: "Order placed", at: "2026-12-19T05:30:00Z" }, { status: "Order ready for dispatch", at: "2026-12-20T05:30:00Z" }] },
    });
    const u = userEvent.setup();
    renderAt(<Checkout />, { route: "/checkout" });
    // The bag can still be changed on the way
    await u.click(screen.getByTestId("delivery-back-button"));
    await u.click(screen.getByTestId("bag-inc-p1"));
    await u.click(screen.getByTestId("bag-dec-p1"));
    await u.click(screen.getByTestId("bag-inc-p1"));
    await u.click(screen.getByTestId("bag-continue-button"));
    await fill(u);
    expect(await screen.findByTestId("payment-later")).toBeInTheDocument();
    expect(screen.getByTestId("delivering-to")).toHaveTextContent("Delivering to Asha Rao, 9845000000, Flat 1, Sample Road, Bengaluru 560001");
    await u.click(screen.getByTestId("payment-back-button"));
    await u.click(screen.getByTestId("delivery-continue-button"));
    await u.click(await screen.findByTestId("pay-button"));
    expect(await screen.findByTestId("order-number")).toHaveTextContent("AO-7");
    expect(await screen.findByTestId("live-tracker")).toBeInTheDocument();
    expect(screen.getByTestId("order-news")).toHaveTextContent("Follow your order in the menu, under Orders.");
    expect(screen.getByTestId("order-step-3")).toHaveTextContent("Order ready for dispatch");
    expect(screen.getByTestId("order-step-3")).toHaveAttribute("aria-current", "step");
    expect(localStorage.getItem("ao_cart")).toBe("[]");
  });

  test("the shopper can choose cash on delivery instead of paying online", async () => {
    cart();
    Object.assign(server.routes, {
      "POST /payments/preview": [{ method: "razorpay", total: 2000, items: ["Vase"] }],
      "POST /orders": { emails: true, orders: [{ payment: "cod", order_number: "AO-10", total: 2000, product_ids: ["p1"] }] },
      "GET /track/AO-10": { public_status: "Order placed", steps: [{ status: "Order placed", at: "2026-12-19T05:30:00Z" }] },
    });
    const u = userEvent.setup();
    renderAt(<Checkout />, { route: "/checkout" });
    await fill(u);
    await u.click(await screen.findByTestId("choose-cod"));
    expect(screen.getByTestId("payment-cod")).toHaveTextContent("Cash on delivery");
    expect(screen.getByTestId("pay-button")).toHaveTextContent("Place order");
    await u.click(screen.getByTestId("pay-button"));
    expect(await screen.findByTestId("order-number")).toHaveTextContent("AO-10");
    expect(called("POST", "/orders")[0].body).toMatchObject({ method: "cod" });
  });

  test("a cancelled order says so on the tracker", async () => {
    cart();
    Object.assign(server.routes, {
      "POST /payments/preview": [{ method: "later", total: 1000, items: ["Vase"] }],
      "POST /orders": { emails: true, orders: [{ payment: "pay_later", order_number: "AO-8", total: 1000, product_ids: ["p1"] }] },
      "GET /track/AO-8": { public_status: "Cancelled", steps: [] },
    });
    const u = userEvent.setup();
    renderAt(<Checkout />, { route: "/checkout" });
    await fill(u);
    await u.click(await screen.findByTestId("pay-button"));
    expect(await screen.findByText("This order was cancelled.")).toBeInTheDocument();
    expect(called("POST", "/orders")[0].body).toMatchObject({ name: "Asha Rao", phone: "9845000000", email: "asha@example.com", address_line1: "Flat 1", address_line2: "Sample Road", address_line3: "Bengaluru 560001" });
    expect(screen.getByTestId("order-news")).toHaveTextContent("We'll email asha@example.com each time your order moves on.");
  });

  test("Razorpay: paid, dismissed, unverified and unavailable", async () => {
    cart();
    let handler;
    let options;
    window.Razorpay = function Razorpay(o) { options = o; this.open = () => { handler = o.handler; }; };
    Object.assign(server.routes, {
      "POST /payments/preview": [{ method: "razorpay", total: 1000, items: ["Vase"] }],
      "POST /orders": { orders: [{ payment: "razorpay", order_id: "o1", key_id: "k", amount: 100000, razorpay_order_id: "r1", order_number: "AO-9", total: 1000, product_ids: ["p1"] }] },
      "POST /payments/verify": fail("Payment verification failed"),
      "GET /track/AO-9": fail("x"),
    });
    const u = userEvent.setup();
    renderAt(<Checkout />, { route: "/checkout" });
    await fill(u);
    expect(await screen.findByTestId("pay-button")).toHaveTextContent("Pay ₹1,000");
    await u.click(screen.getByTestId("pay-button"));
    await waitFor(() => expect(handler).toBeDefined());
    const again = async () => {
      handler = undefined;
      await waitFor(() => expect(screen.getByTestId("pay-button")).toBeEnabled());
      await u.click(screen.getByTestId("pay-button"));
      await waitFor(() => expect(handler).toBeDefined());
    };
    const paid = { razorpay_payment_id: "p", razorpay_signature: "s", razorpay_order_id: "r1" };
    await act(async () => options.modal.ondismiss());
    await again();
    await act(async () => handler(paid));
    expect(screen.queryByTestId("order-success")).toBeNull();
    // Nothing was paid for certain, so the bag is as it was
    expect(JSON.parse(localStorage.getItem("ao_cart"))).toHaveLength(1);
    server.routes["POST /payments/verify"] = { order_number: "AO-9", total: 1000 };
    await again();
    await act(async () => handler(paid));
    expect(await screen.findByTestId("order-success")).toBeInTheDocument();
    delete window.Razorpay;
  });

  test("a bag from several admins becomes an order for each, paid to its own account", async () => {
    localStorage.setItem("ao_cart", JSON.stringify(["p1", "p2", "p3", "p4"].map((id) => ({ id, name: id, price: 1000, qty: 1, image_url: "", origin: "" }))));
    const opened = [];
    const scroll = jest.spyOn(window, "scrollTo");
    window.Razorpay = function Razorpay(o) { this.open = () => opened.push(o); };
    const order = (n, payment, over = {}) => ({ payment, order_id: `o${n}`, order_number: `AO-${n}`, total: 1000, product_ids: [`p${n}`], pay_to: null, ...over });
    Object.assign(server.routes, {
      "POST /payments/preview": ["razorpay", "bank", "upi", "razorpay"].map((method, n) => ({ method, total: 1000, items: [`Item ${n + 1}`] })),
      "POST /orders": { orders: [
        order(1, "razorpay", { key_id: "key-one" }),
        order(2, "bank", { pay_to: { method: "bank", account_name: "Meera", account_number: "000011112222", ifsc: "SBIN0001234", bank_name: "" } }),
        order(3, "upi", { pay_to: { method: "upi", upi_id: "ravi@bank", account_name: "Ravi" } }),
        order(4, "razorpay", { key_id: "key-four" }),
      ] },
      "POST /payments/verify": {},
      "GET /track/*": { public_status: "Order placed", steps: [] },
    });
    const u = userEvent.setup();
    renderAt(<Checkout />, { route: "/checkout" });
    await fill(u);
    expect(await screen.findByTestId("payment-split")).toHaveTextContent("4 orders");
    expect(screen.getByTestId("payment-bank")).toHaveTextContent("₹1,000 for Item 2");
    await u.click(screen.getByTestId("pay-button"));
    // One payment window at a time, each with that admin's own key
    await waitFor(() => expect(opened).toHaveLength(1));
    expect(opened[0].key).toBe("key-one");
    await act(async () => opened[0].handler({ razorpay_payment_id: "p" }));
    await waitFor(() => expect(opened).toHaveLength(2));
    expect(opened[1].key).toBe("key-four");
    await act(async () => opened[1].modal.ondismiss());
    expect(await screen.findByTestId("order-left")).toBeInTheDocument();
    expect(scroll).toHaveBeenLastCalledWith(0, 0);
    expect(scroll).toHaveBeenCalledTimes(3);
    // Without an account there is no Orders page to come back to
    expect(screen.getByTestId("order-news")).toHaveTextContent("Please keep your order number");
    expect(screen.getAllByText("Keep these details until you've paid.")).toHaveLength(2);
    expect(screen.getAllByTestId("order-number").map((e) => e.textContent)).toEqual(["AO-2", "AO-3", "AO-1"]);
    expect(screen.getByTestId("pay-to-AO-2")).toHaveTextContent("000011112222");
    expect(screen.getByTestId("pay-to-AO-2")).not.toHaveTextContent("Bank");
    expect(screen.getByTestId("pay-to-AO-3")).toHaveTextContent("ravi@bank");
    expect(screen.getByText("Open a UPI app")).toHaveAttribute("href", "upi://pay?pa=ravi%40bank&pn=Ravi&am=1000.00&cu=INR&tn=AO-3");
    expect(JSON.parse(localStorage.getItem("ao_cart")).map((i) => i.id)).toEqual(["p4"]);
    delete window.Razorpay;
  });

  test("a bag that can't be ordered says why, and can't be paid for", async () => {
    cart();
    server.routes["POST /payments/preview"] = fail("Vase is sold out");
    const u = userEvent.setup();
    renderAt(<Checkout />, { route: "/checkout" });
    await fill(u);
    expect(await screen.findByTestId("payment-failed")).toHaveTextContent("Vase is sold out");
    expect(screen.getByTestId("pay-button")).toBeDisabled();
  });

  test("the Razorpay script failing to load is reported", async () => {
    cart();
    Object.assign(server.routes, {
      "POST /payments/preview": [{ method: "razorpay", total: 1000, items: ["Vase"] }],
      "POST /orders": { orders: [{ payment: "razorpay", order_id: "o1", product_ids: ["p1"] }] },
    });
    const u = userEvent.setup();
    renderAt(<Checkout />, { route: "/checkout" });
    await fill(u);
    await u.click(await screen.findByTestId("pay-button"));
    const script = document.querySelector('script[src*="razorpay"]');
    await act(async () => script.onerror());
    expect(screen.getByTestId("pay-button")).not.toBeDisabled();
    await u.click(screen.getByTestId("pay-button"));
    window.Razorpay = function Razorpay() { this.open = () => {}; };
    await act(async () => document.querySelectorAll('script[src*="razorpay"]')[1].onload());
    delete window.Razorpay;
  });
});

describe("other pages", () => {
  test.each(["terms", "privacy", "exchange", "help"])("legal: %s", (page) => {
    renderAt(<Legal page={page} />);
    expect(screen.getByTestId(`legal-${page}`)).toBeInTheDocument();
  });

  test("the exchange policy says what the terms say about it, word for word, and where to write", () => {
    renderAt(<Legal page="exchange" />);
    const doc = screen.getByTestId("policy");
    const terms = TERMS.split("\n");
    const from = terms.indexOf("### Returns, Exchanges and Refunds");
    for (const line of terms.slice(from + 1, terms.indexOf("# 3. Intellectual Property"))) expect(doc.textContent).toContain(line.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1"));
    expect(doc).not.toHaveTextContent("Intellectual Property");
    expect(within(doc).getByRole("link", { name: "Section 17" })).toHaveAttribute("href", "/terms#17-contact-us");
    expect(within(doc).getByRole("link", { name: "support@theancientorigins.com" })).toHaveAttribute("href", "mailto:support@theancientorigins.com");
  });

  test("without contact details of its own, the help page gives the support address, never a placeholder", () => {
    renderAt(<Legal page="help" />);
    expect(screen.getByTestId("legal-help")).not.toHaveTextContent(/placeholder/);
    expect(screen.getByRole("link", { name: "support@theancientorigins.com" })).toBeInTheDocument();
  });

  test("every policy is listed in the footer with Our story and Need help", () => {
    renderAt(<Legal page="help" />);
    const about = within(screen.getByTestId("site-footer")).getByRole("navigation", { name: "About us" });
    expect(within(about).getAllByRole("link").map((a) => [a.textContent, a.getAttribute("href")])).toEqual([
      ["Our story", "/home"], ["Watch the story", "/intro"], ["Need help?", "/help"], ["Exchange policy", "/exchange"], ["Privacy policy", "/privacy"], ["Terms of service", "/terms"],
    ]);
  });

  test("the privacy policy is all there, with headings to jump to, nested lists and working links", () => {
    renderAt(<Legal page="privacy" />);
    const doc = screen.getByTestId("policy");
    const jumps = within(within(doc).getByRole("navigation", { name: "On this page" })).getAllByRole("link");
    expect(jumps).toHaveLength(8);
    for (const a of jumps) expect(document.getElementById(a.getAttribute("href").slice(1))).toHaveTextContent(a.textContent);
    // Every word of it, and none of the marks it is written with
    const words = PRIVACY.split("\n").map((l) => l.replace(/^(#{1,3}|--?) /, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1"));
    for (const w of words) expect(doc.textContent).toContain(w);
    expect(doc.textContent).not.toMatch(/\]\(|^#|\n- |generator/i);
    expect(within(doc).getByText(/^Chat transcripts/).closest("ul").parentElement.closest("li")).toHaveTextContent(/^Customer Support Data/);
    expect(within(doc).getByRole("link", { name: "8861248333" })).toHaveAttribute("href", "tel:+918861248333");
    expect(within(doc).getAllByRole("link", { name: "Read their Privacy Policy here." })).toHaveLength(2);
    expect(screen.getByText(/Last updated: 23 December 2026/)).toBeInTheDocument();
  });

  test("the peacock peeps round a half-open door, behind the door, with the sign on the handle", () => {
    renderAt(<Legal page="privacy" />);
    const art = screen.getByRole("img", { name: /peacock peeping round a half-open door.*Do not disturb!/ });
    expect(within(art).getByTestId("door-sign")).toHaveTextContent("Do notdisturb!");
    expect(within(art).getAllByTestId("feather").length).toBeGreaterThan(10);
    const css = require("fs").readFileSync("src/index.css", "utf8");
    for (const part of ["pd-peep", "pd-eye", "pd-sign", "pd-fan", "pd-crest"]) {
      expect(art.querySelector(`.${part}`)).not.toBeNull();
      expect(css).toMatch(new RegExp(`\\.${part} \\{[^}]*animation:`));
    }
    expect(css).toMatch(/prefers-reduced-motion: reduce\) \{\s*\[class\^="pd-"\][^{]*\{ animation: none !important; \}/);
    // It keeps its place on the screen, behind the policy, while the page scrolls
    expect(art).toHaveClass("fixed", "z-0", "pointer-events-none");
    expect(screen.getByTestId("policy").closest(".z-10")).not.toBeNull();
    expect(screen.getByTestId("site-footer")).toHaveClass("relative");
  });

  test("the terms are all there, with headings to jump to, bold words and working links", () => {
    renderAt(<Legal page="terms" />);
    const doc = screen.getByTestId("policy");
    const jumps = within(within(doc).getByRole("navigation", { name: "On this page" })).getAllByRole("link");
    expect(jumps).toHaveLength(17);
    for (const a of jumps) expect(document.getElementById(a.getAttribute("href").slice(1))).toHaveTextContent(a.textContent);
    const words = TERMS.split("\n").map((l) => l.replace(/^(#{1,3}|-) /, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/\*\*/g, ""));
    for (const w of words) expect(doc.textContent).toContain(w);
    expect(doc.textContent).not.toMatch(/\*\*|\]\(|placeholder/);
    // They go by one name everywhere
    expect(doc.textContent).not.toMatch(/terms and conditions|generator/i);
    expect(within(doc).getByText("Affiliate").tagName).toBe("STRONG");
    expect(within(doc).getByRole("link", { name: "Privacy Policy" })).toHaveAttribute("href", "/privacy");
    expect(document.getElementById(within(doc).getByRole("link", { name: "Section 17" }).getAttribute("href").slice(1))).toHaveTextContent("17. Contact Us");
    expect(screen.getByText(/Last updated: 23 December 2026/)).toBeInTheDocument();
  });

  test("the peacock serves the terms in a suit and sunglasses, and stays while the page scrolls", () => {
    renderAt(<Legal page="terms" />);
    const art = screen.getByRole("img", { name: /peacock in a suit, looking at you over its sunglasses/ });
    expect(screen.queryByTestId("peacock-door")).toBeNull();
    expect(within(art).getByTestId("service-sign")).toHaveTextContent("At your service*terms apply");
    expect(within(within(art).getByTestId("tray")).getByTestId("scroll")).toBeInTheDocument();
    const css = require("fs").readFileSync("src/index.css", "utf8");
    for (const part of ["pd-shades", "pd-brow", "pd-tilt", "pd-lid", "pd-bell", "pd-tail", "pd-tuft"]) {
      expect(art.querySelector(`.${part}`)).not.toBeNull();
      expect(css).toMatch(new RegExp(`\\.${part} \\{[^}]*animation:`));
    }
    expect(art).toHaveClass("fixed", "z-0", "pointer-events-none");
  });

  test("the QR landing page", () => {
    renderAt(<Special />);
    expect(screen.getByTestId("special-explore-button")).toHaveAttribute("href", "/store");
  });

  test("the QR sticker sheet", async () => {
    const u = userEvent.setup();
    renderAt(<QrSticker />);
    expect(screen.getByTestId("qr-local-warning")).toBeInTheDocument();
    const urlBox = screen.getByTestId("qr-url-input");
    await u.clear(urlBox);
    await u.type(urlBox, "https://theancientorigins.com/special");
    expect(screen.queryByTestId("qr-local-warning")).toBeNull();
    await u.clear(urlBox);
    await u.type(urlBox, "not a url");
    expect(screen.getByTestId("qr-local-warning")).toBeInTheDocument();
    fireEvent.change(screen.getByTestId("qr-copies-input"), { target: { value: "999" } });
    expect(screen.getByTestId("qr-copies-input")).toHaveValue(60);
    fireEvent.change(screen.getByTestId("qr-copies-input"), { target: { value: "" } });
    expect(screen.getByTestId("qr-copies-input")).toHaveValue(1);
    await u.click(screen.getByRole("button", { name: /Large/ }));
    await u.click(screen.getByTestId("qr-print-button"));
    expect(window.print).toHaveBeenCalled();
  });

  test.each([["/home", <Landing key="l" />], ["/help", <Legal key="h" page="help" />], ["/checkout", <Checkout key="c" />], ["/account", <AuthPage key="a" />], ["/special", <Special key="s" />]])("%s has the same header and footer as the shop", (route, page) => {
    renderAt(page, { route });
    for (const id of ["top-bar", "site-header", "site-footer"]) expect(screen.getAllByTestId(id)).toHaveLength(1);
    expect(within(screen.getByTestId("site-header")).getByTestId("nav-logo")).toBeInTheDocument();
    // Themes are the owner's to choose, so there's nothing here to change them with
    expect(screen.queryByTestId("mode-picker")).toBeNull();
  });
});

describe("backdrop", () => {
  const { Backdrop } = require("@/components/site/Backdrop");
  const { tile, asBackground, NEAR, FAR, NEAR_SIZE, FAR_SIZE } = require("@/components/site/blossoms");

  test("the porcelain glaze and its cobalt flowers sit behind every page, out of the way of clicks and screen readers", () => {
    render(<Backdrop />);
    const sky = screen.getByTestId("backdrop");
    expect(sky).toHaveAttribute("aria-hidden");
    expect(sky).toHaveClass("ao-backdrop", "no-print");
    expect(sky).toHaveAttribute("data-look", "default");
    for (const id of ["art-crackle", "art-flowers"]) {
      expect(screen.getByTestId(id)).toHaveClass("ao-tile");
      expect(screen.getByTestId(id).style.getPropertyValue("--tile")).toContain("data:image/svg+xml");
    }
  });

  test("every flower has three petals, and pieces crossing an edge are drawn again opposite", () => {
    const flowers = (svg) => svg.split("<circle r=\"4.5\"").length - 1;
    // One flower in the middle: drawn once, three petals
    const one = tile([{ x: 200, y: 200, s: 1, r: 0, tone: "blue" }], 400);
    expect(flowers(one)).toBe(1);
    expect(one.split('fill="url(#p-blue)"').length - 1).toBe(3);
    // In a corner: drawn in all four corners so the tiles join seamlessly
    expect(flowers(tile([{ x: 10, y: 10, s: 1, r: 0, tone: "teal" }], 400))).toBe(4);
    expect(flowers(tile([{ x: 390, y: 200, s: 1, r: 0, tone: "pale" }], 400))).toBe(2);
    // Sprigs are drawn as leaves on a twig, not flowers
    const sprig = tile([{ sprig: true, x: 200, y: 200, s: 1, r: 0 }], 400);
    expect(flowers(sprig)).toBe(0);
    expect(sprig.split('fill="url(#leaf)"').length - 1).toBe(5);
    // The real tiles hold flowers in more than one colour and make valid backgrounds
    for (const [pieces, size] of [[NEAR, NEAR_SIZE], [FAR, FAR_SIZE]]) {
      expect(flowers(tile(pieces, size))).toBeGreaterThanOrEqual(pieces.filter((p) => !p.sprig).length);
      expect(new Set(pieces.filter((p) => !p.sprig).map((p) => p.tone)).size).toBeGreaterThan(1);
    }
    expect(asBackground("<svg/>")).toBe('url("data:image/svg+xml,%3Csvg%2F%3E")');
  });
});
