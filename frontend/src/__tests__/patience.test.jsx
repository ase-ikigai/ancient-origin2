// What happens when the server is slow, away for a moment, or doesn't answer at all: the shop never
// sits there with nothing on it.
import { act, screen, waitFor } from "@testing-library/react";
import axios from "axios";
import Shop from "@/pages/Shop";
import Store from "@/pages/Store";
import { forget, recall, remember } from "@/lib/shelf";
import { renderAt } from "@/test-utils/render";

jest.mock("@/lib/api", () => require("@/test-utils/mockApi").apiModule());
const { server, fail } = require("@/test-utils/mockApi");
const { api, PATIENCE } = jest.requireActual("@/lib/api");

const SAREE = { id: "s1", name: "Banarasi Silk Saree", price: 6950, image_url: "/demo/a.jpg", in_stock: true, is_new: true, is_best: true };
const VASE = { id: "v1", name: "Neel Floral Vase", price: 1850, image_url: "/demo/b.jpg", in_stock: true };

describe("asking the server", () => {
  afterEach(() => jest.useRealTimers());

  // Each request meets the next of these: a status, or a word for no answer at all
  const meets = (...answers) => {
    const asked = [];
    const adapter = async (c) => {
      asked.push({ method: c.method, timeout: c.timeout });
      const a = answers[Math.min(asked.length, answers.length) - 1];
      if (a === "lost") throw new axios.AxiosError("timeout", "ECONNABORTED", c, {});
      if (a === "left") throw new axios.CanceledError("left", c);
      const response = { status: a, data: "pieces", headers: {}, config: c };
      if (a >= 400) throw new axios.AxiosError("no", "ERR", c, {}, response);
      return response;
    };
    return [asked, adapter];
  };
  const settle = async (request) => {
    let end;
    request.then((r) => { end = r.data; }, (e) => { end = e; });
    for (let i = 0; i < 4; i++) await act(async () => { await jest.advanceTimersByTimeAsync?.(2500) ?? jest.advanceTimersByTime(2500); });
    return end;
  };

  test("no answer, or a server being replaced, is asked again with more patience each time", async () => {
    jest.useFakeTimers();
    const [asked, adapter] = meets("lost", 502, 200);
    expect(await settle(api.get("/products", { adapter }))).toBe("pieces");
    expect(asked.map((a) => a.timeout)).toEqual(PATIENCE);
  });

  test("it stops after the third time, and says what went wrong", async () => {
    jest.useFakeTimers();
    const [asked, adapter] = meets("lost");
    expect(await settle(api.get("/products", { adapter }))).toMatchObject({ code: "ECONNABORTED" });
    expect(asked).toHaveLength(3);
  });

  test.each([["a real refusal", "get", 404], ["a page that was left", "get", "left"], ["an order", "post", "lost"], ["an order the server was too busy for", "post", 503]])("%s is never repeated", async (_, method, answer) => {
    jest.useFakeTimers();
    const [asked, adapter] = meets(answer, 200);
    expect(await settle(api.request({ url: "/x", method, adapter }))).toBeInstanceOf(Error);
    expect(asked).toHaveLength(1);
    if (method === "post") expect(asked[0].timeout).toBe(0); // and is given all the time it needs
  });

  test("a request with its own time limit keeps it", async () => {
    const [asked, adapter] = meets(200);
    await api.get("/x", { adapter, timeout: 5 });
    expect(asked[0].timeout).toBe(5);
  });
});

describe("a shelf seen before", () => {
  test("is known by what it holds, whichever way it was asked for", () => {
    expect(recall()).toBeNull();
    remember({}, [SAREE]);
    expect(recall({ section: "all", origin: "", category: "", state: "", sort: "newest" })).toEqual([SAREE]);
    expect(recall({ section: "fresh" })).toBeNull();
    remember({}, []); // an empty one isn't kept
    expect(recall()).toBeNull();
    remember({}, [SAREE]);
    forget();
    expect(recall()).toBeNull();
  });

  test("the collection opens at once from the home page, even if the server then says nothing", async () => {
    server.routes["GET /products"] = [SAREE, VASE];
    const { unmount } = renderAt(<Store />, { route: "/store" });
    await screen.findByText("Banarasi Silk Saree");
    unmount();
    server.routes["GET /products"] = () => new Promise(() => {});
    renderAt(<Shop />, { route: "/shop" });
    expect(await screen.findAllByTestId("saree-card")).toHaveLength(2); // as soon as the categories are there
    expect(screen.queryByTestId("fetching")).toBeNull();
  });

  test("it is brought up to date when the answer comes, and kept when it doesn't", async () => {
    remember({}, [SAREE]);
    server.routes["GET /products"] = [VASE];
    const first = renderAt(<Shop />, { route: "/shop" });
    expect(await screen.findByText("Neel Floral Vase")).toBeInTheDocument();
    expect(screen.queryByText("Banarasi Silk Saree")).toBeNull();
    first.unmount();
    server.routes["GET /products"] = fail("down", 500);
    for (const Page of [Shop, Store]) {
      const { unmount } = renderAt(<Page />, { route: "/shop" });
      await act(async () => { await new Promise((ok) => setTimeout(ok, 50)); });
      expect(screen.queryByTestId("store-error")).toBeNull();
      unmount();
    }
  });

  test("one not seen before keeps card-shaped places, and says so if it takes long", async () => {
    let answer;
    server.routes["GET /products"] = () => new Promise((ok) => { answer = ok; });
    jest.useFakeTimers();
    renderAt(<Shop />, { route: "/shop?section=fresh" });
    expect(screen.getAllByTestId("fetching-card")).toHaveLength(8);
    expect(screen.getByTestId("fetching")).toHaveClass("sr-only");
    await act(async () => jest.advanceTimersByTime(3600));
    expect(screen.getByTestId("fetching")).toHaveTextContent("Our pieces are taking longer than usual to load. Still trying…");
    expect(screen.getByTestId("fetching")).not.toHaveClass("sr-only");
    jest.useRealTimers();
    await act(async () => answer([SAREE]));
    await waitFor(() => expect(screen.getByText("Banarasi Silk Saree")).toBeInTheDocument());
    expect(screen.queryByTestId("fetching-card")).toBeNull();
  });
});
