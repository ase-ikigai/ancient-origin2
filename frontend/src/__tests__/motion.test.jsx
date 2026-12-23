import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { Link, Route, Routes, useNavigate, useNavigationType } from "react-router-dom";
import { renderAt, product } from "@/test-utils/render";
import { Glass } from "@/components/site/Glass";
import { GlideRouter } from "@/components/site/GlideRouter";
import { JourneyMap } from "@/components/site/JourneyMap";
import { Photo } from "@/components/site/Photo";
import { MeetPrema } from "@/components/site/Prema";
import { ProductCard } from "@/components/site/ProductCard";
import { Reveal } from "@/components/site/Reveal";
import ProductDetail from "@/pages/ProductDetail";
import { carry, glide, lessMotion, PIECE } from "@/lib/motion";

jest.mock("@/lib/api", () => require("@/test-utils/mockApi").apiModule());
const { server, fail } = require("@/test-utils/mockApi");
const mockStill = { now: false };
jest.mock("framer-motion", () => ({ ...jest.requireActual("framer-motion"), useReducedMotion: () => mockStill.now }));

const page = document.documentElement;
// Everything watched counts as on the screen
class Seen {
  constructor(cb) { this.cb = cb; }
  observe(target) { this.cb([{ target, isIntersecting: true, intersectionRatio: 1 }], this); }
  unobserve() {}
  disconnect() {}
}
let NotSeen; // the usual stand-in, for which nothing ever is
beforeEach(() => {
  mockStill.now = false;
  NotSeen = window.IntersectionObserver;
});
afterEach(() => {
  jest.useRealTimers();
  window.IntersectionObserver = NotSeen;
  delete document.startViewTransition;
  delete page.dataset.gliding;
});

// A browser that can dissolve from one page to the next; `end` finishes each one
function dissolves() {
  const ends = [];
  document.startViewTransition = jest.fn((change) => {
    change();
    return { ready: Promise.reject(new Error("skipped")), finished: new Promise((ok) => ends.push(ok)) };
  });
  return ends;
}

describe("changing the page", () => {
  test("it dissolves, and the header is only named while it does", async () => {
    const ends = dissolves();
    const [one, two] = [jest.fn(), jest.fn()];
    const first = glide(one);
    const second = glide(two); // overtakes the first
    expect(one).toHaveBeenCalledTimes(1);
    expect(two).toHaveBeenCalledTimes(1);
    ends[0]();
    await first;
    expect(page.dataset.gliding).toBe("");
    ends[1]();
    await second;
    expect(page.dataset.gliding).toBeUndefined();
  });

  test("it simply happens where the browser can't, or less motion is preferred", () => {
    const change = jest.fn();
    glide(change);
    dissolves();
    const { matchMedia } = window;
    window.matchMedia = (q) => ({ matches: q.includes("reduce") });
    expect(lessMotion()).toBe(true);
    glide(change);
    window.matchMedia = matchMedia;
    expect(change).toHaveBeenCalledTimes(2);
    expect(document.startViewTransition).not.toHaveBeenCalled();
  });

  test("going somewhere dissolves; a redirect and a phone's own swipe back don't", async () => {
    dissolves();
    window.history.replaceState(null, "", "/a");
    const Go = () => {
      const nav = useNavigate();
      return <><Link to="/b">On</Link><button onClick={() => nav("/c", { replace: true })}>Redirect</button><i data-testid="how">{useNavigationType()}</i></>;
    };
    render(<GlideRouter><Go /><Routes>{["a", "b", "c"].map((k) => <Route key={k} path={k} element={<p>Page {k}</p>} />)}</Routes></GlideRouter>);
    fireEvent.click(screen.getByText("On"));
    expect(screen.getByText("Page b")).toBeInTheDocument();
    expect(screen.getByTestId("how")).toHaveTextContent("PUSH");
    expect(document.startViewTransition).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByText("Redirect"));
    expect(screen.getByText("Page c")).toBeInTheDocument();
    act(() => { window.dispatchEvent(Object.assign(new PopStateEvent("popstate"), { hasUAVisualTransition: true })); });
    expect(document.startViewTransition).toHaveBeenCalledTimes(1);
  });
});

test("an item opened from its card is there at once, its photograph carried over", async () => {
  const p = product();
  let answer;
  Object.assign(server.routes, { "GET /products/p1": () => new Promise((ok) => { answer = ok; }), "GET /products": [] });
  const { unmount } = renderAt(<ProductCard p={p} />, { route: "/shop" });
  const photo = screen.getByAltText(p.name);
  document.body.insertAdjacentHTML("beforeend", '<img data-piece style="view-transition-name: piece">');
  const before = document.querySelector("[data-piece]");
  fireEvent.click(screen.getByTestId("saree-card-link-p1"));
  expect(photo.style.viewTransitionName).toBe(PIECE);
  expect(before.style.viewTransitionName).toBe("none"); // no two things may hold the name
  before.remove();
  carry(null);
  unmount();

  renderAt(<ProductDetail />, { route: { pathname: "/saree/p1", state: { piece: p } }, path: "/saree/:id" });
  expect(screen.getByTestId("product-name")).toHaveTextContent(p.name);
  expect(screen.getByTestId("gallery-main")).toHaveAttribute("data-piece");
  await act(async () => answer({ ...p, name: "Neel Vase, large" }));
  expect(screen.getByTestId("product-name")).toHaveTextContent("Neel Vase, large");
});

test("an item that has gone since its card was drawn says so", async () => {
  Object.assign(server.routes, { "GET /products/p1": fail("Not found", 404), "GET /products": [] });
  renderAt(<ProductDetail />, { route: { pathname: "/saree/p1", state: { piece: product() } }, path: "/saree/:id" });
  expect(await screen.findByText(/isn't in the collection any more/)).toBeInTheDocument();
  expect(screen.queryByTestId("product-name")).toBeNull();
});

test("light follows the mouse over glass, from one thing to the next, and a finger leaves it alone", () => {
  let paint;
  const raf = jest.spyOn(window, "requestAnimationFrame").mockImplementation((f) => { paint = f; return 1; });
  const { unmount } = render(<><Glass /><div data-glass="lean" data-testid="card"><b>In</b></div><button className="bq-btn">Buy</button><p>Out</p></>);
  const card = screen.getByTestId("card");
  card.getBoundingClientRect = () => ({ left: 100, top: 50, width: 200, height: 100 });
  const move = (el, over) => fireEvent(el, Object.assign(new MouseEvent("pointermove", { bubbles: true, clientX: 150, clientY: 125 }), over));
  move(screen.getByText("In"), { pointerType: "touch" });
  expect(raf).not.toHaveBeenCalled();
  move(screen.getByText("In"));
  move(screen.getByText("In"));
  expect(raf).toHaveBeenCalledTimes(1); // at most once a frame
  paint();
  expect(card.dataset.lit).toBe("");
  expect(["--px", "--py", "--gx", "--gy"].map((v) => card.style.getPropertyValue(v))).toEqual(["50px", "75px", "-0.500", "0.500"]);
  move(screen.getByText("Buy"));
  paint();
  expect(card.dataset.lit).toBeUndefined();
  expect(screen.getByText("Buy").dataset.lit).toBe("");
  fireEvent(page, new MouseEvent("pointerleave"));
  expect(screen.getByText("Buy").dataset.lit).toBeUndefined();
  fireEvent(page, new MouseEvent("pointerleave"));
  move(screen.getByText("Out"));
  paint();
  expect(document.querySelector("[data-lit]")).toBeNull();
  unmount();
  raf.mockRestore();
});

test("a photograph shows once it has loaded, or failed to; one already here is simply there", () => {
  const complete = jest.spyOn(HTMLImageElement.prototype, "complete", "get").mockReturnValue(false);
  render(<><Photo src="/a.jpg" alt="A" /><Photo src="/b.jpg" alt="B" /></>);
  const [a, b] = [screen.getByAltText("A"), screen.getByAltText("B")];
  expect(a.dataset.ready).toBeUndefined();
  fireEvent.load(a);
  fireEvent.error(b);
  expect([a.dataset.ready, b.dataset.ready]).toEqual(["", ""]);
  complete.mockReturnValue(true);
  render(<Photo src="/c.jpg" alt="C" />);
  expect(screen.getByAltText("C").dataset.ready).toBe("");
  complete.mockRestore();
});

test("what is scrolled to rises into place, unless less motion is preferred", () => {
  const { unmount } = render(<Reveal data-testid="r">Hello</Reveal>);
  expect(screen.getByTestId("r").style.opacity).toBe("0");
  unmount();
  mockStill.now = true;
  render(<Reveal data-testid="r">Hello</Reveal>);
  expect(screen.getByTestId("r").style.opacity).not.toBe("0");
});

describe("Prema", () => {
  const act_ = () => screen.getByTestId("prema-stage").dataset.act;

  const pass = (ms) => act(async () => jest.advanceTimersByTime(ms));

  test("at the office she says why a peacock, then twirls into her saree and has the last word, and does it again when asked", async () => {
    jest.useFakeTimers();
    window.IntersectionObserver = Seen;
    render(<MeetPrema />);
    expect(screen.getByRole("heading")).toHaveTextContent("Meet our brand ambassador, Prema!");
    const atWork = screen.getByRole("img", { name: /at the office in a dark suit, a white shirt and glasses/ });
    expect(atWork).not.toHaveClass("is-dressed");
    expect(screen.getByTestId("office")).not.toHaveClass("is-gone");
    await pass(300);
    expect([...screen.getByTestId("prema-says").children].map((l) => l.textContent)).toEqual(["Why a peacock, you might ask?", "But why not!"]);
    expect(screen.getByTestId("prema")).toHaveClass("is-talking");
    await pass(4700);
    expect(act_()).toBe("2");
    expect(await screen.findByText("Think I can't wear sarees?")).toBeInTheDocument();
    await pass(2400);
    expect(act_()).toBe("3");
    const dressed = screen.getByRole("img", { name: /saree.*lipstick.*bindi.*jhumkas/ });
    expect(dressed).toHaveClass("is-dressed");
    expect(dressed).not.toHaveClass("is-talking");
    expect(within(dressed).getByTestId("bindi")).toBeInTheDocument();
    expect(screen.getByTestId("office")).toHaveClass("is-gone");
    await pass(2400);
    expect(act_()).toBe("4");
    expect(await screen.findByText("Think again!")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Watch her again"));
    expect(act_()).toBe("0");
    expect(screen.getByTestId("prema").dataset.dressed).toBe("false");
    expect(screen.getByTestId("office")).not.toHaveClass("is-gone");
  });

  test("with less motion she is dressed already", () => {
    mockStill.now = true;
    render(<MeetPrema />);
    expect(act_()).toBe("0"); // off the screen, waiting
    fireEvent.click(screen.getByTestId("prema-again"));
    expect(act_()).toBe("4");
  });
});

describe("the journey of a piece", () => {
  const lit = () => [1, 2, 3, 4, 5].filter((n) => screen.getByTestId(`journey-${n}`).dataset.on === "true");

  test("five steps, in order, from the maker to the door", () => {
    render(<JourneyMap />);
    expect(screen.getByRole("heading")).toHaveTextContent(/^The journey$/);
    expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual([
      "1. Every thread of fabric is woven with grace in factories all over India. And the result? A beautiful Banarasi silk, flawlessly crafted in time.",
      "2. All your favourite products are collected from all over India, each product carrying its own legacy.",
      "3. The collection of products reaches our warehouse, and is stored safely, ready for shipment.",
      "4. When you place an order, this product is identified, packed and sent right to your doorstep!",
      "5. The result? A jacket you'll admire for the next year!",
    ]);
    expect(lit()).toEqual([]); // until it is scrolled to
  });

  test("a parcel goes round once, lighting each step, and then they are all lit until one is pointed at", async () => {
    jest.useFakeTimers();
    window.IntersectionObserver = Seen;
    render(<JourneyMap />);
    await act(async () => jest.advanceTimersByTime(1300));
    for (const n of [1, 2, 3, 4]) {
      expect(lit()).toEqual([n]);
      expect(within(screen.getByTestId(`journey-${n}`)).getByTestId("parcel")).toBeInTheDocument();
      await act(async () => jest.advanceTimersByTime(1500));
    }
    expect(lit()).toEqual([1, 2, 3, 4, 5]);
    await act(async () => jest.advanceTimersByTime(5000));
    expect(within(screen.getByTestId("journey-5")).getByTestId("parcel")).toBeInTheDocument();
    fireEvent.pointerEnter(screen.getByTestId("journey-2"));
    expect(lit()).toEqual([2]);
    fireEvent.pointerLeave(screen.getByTestId("journey-2"));
    expect(lit()).toEqual([1, 2, 3, 4, 5]);
  });

  test("with less motion it is all there from the start", async () => {
    mockStill.now = true;
    render(<JourneyMap />);
    await waitFor(() => expect(lit()).toEqual([1, 2, 3, 4, 5]));
    expect(screen.queryByTestId("parcel")).toBeNull();
  });
});
