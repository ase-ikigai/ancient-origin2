import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CATS, renderAt, signIn } from "@/test-utils/render";
import SpecialRequests from "@/pages/SpecialRequests";
import { SideMenu } from "@/components/site/SideMenu";
import { today } from "@/components/site/RequestForms";
import { shrink } from "@/lib/shrink";
import { FORGET } from "@/lib/notices";

jest.mock("@/lib/api", () => require("@/test-utils/mockApi").apiModule());
const { server, called, fail } = require("@/test-utils/mockApi");

const at = "2026-12-22T05:30:00Z";
const line = (id, role, text, photos = []) => ({ id, role, text, photos, at });
const DOOR = { id: "r1", kind: "custom", title: "Carved door", at, messages: [line("a", "customer", "Carved door", ["/api/uploads/s.jpg"]), line("b", "owner", "Like this?", ["/api/uploads/o.jpg"])] };
const LAMP = { id: "r2", kind: "item", title: "Brass lamp", at, messages: [line("c", "customer", "Brass lamp")] };
const pic = (name) => new File(["x"], name, { type: "image/jpeg" });
const page = (q = "") => renderAt(<SpecialRequests />, { route: `/special-requests${q}` });

beforeEach(() => {
  window.HTMLElement.prototype.scrollIntoView = jest.fn();
  let n = 0;
  Object.assign(server.routes, { "GET /categories": CATS, "POST /notifications/read": { ok: true }, "POST /requests/photos": () => ({ url: `/api/uploads/p${++n}.jpg` }) });
});
afterEach(() => {
  delete global.createImageBitmap;
  jest.useRealTimers();
});

test("a custom order is described, pictured and sent, once ready for an advance", async () => {
  server.routes["POST /requests"] = { ok: true, id: "r1", message: "Sent to our team." };
  server.routes["POST /requests/mine"] = [DOOR];
  const u = userEvent.setup();
  page();
  expect(screen.getByTestId("makers-scene")).toBeInTheDocument();
  expect(screen.getByTestId("request-form")).toBeInTheDocument();
  await u.click(screen.getByTestId("form-custom"));
  expect(screen.getByTestId("form-custom")).toHaveAttribute("aria-current", "page");
  await u.click(await screen.findByLabelText("Wooden handicrafts"));
  await u.type(screen.getByLabelText("What should we make?"), "Carved door");
  await u.type(screen.getByLabelText("Describe your design"), "Peacocks");
  await u.type(screen.getByLabelText("Budget for each, in ₹ (optional)"), "25000");
  fireEvent.change(screen.getByLabelText("Needed by (optional)"), { target: { value: "2099-01-31" } });
  await u.upload(screen.getByTestId("request-photos"), [pic("1.jpg"), pic("2.jpg")]);
  await u.click(await screen.findByRole("button", { name: "Remove photo 1" }));
  await u.click(screen.getByTestId("request-discuss"));
  await u.type(screen.getByLabelText("Mobile number"), "98765 43210");
  await u.type(screen.getByLabelText("Email address"), "ravi@example.com");
  // The browser holds it back until they've agreed (the test one doesn't; the server checks as well)
  expect(screen.getByTestId("request-advance")).toBeInvalid();
  await u.click(screen.getByTestId("request-advance"));
  await u.click(screen.getByTestId("request-send"));
  expect(await screen.findByTestId("request-sent")).toHaveTextContent("Sent to our team.");
  expect(called("POST", "/requests")[0].body).toEqual({ kind: "custom", product: "Carved door", quantity: 1, category: "wood", state: "", custom: "Peacocks", needed_by: "2099-01-31", budget: 25000, photos: ["/api/uploads/p2.jpg"], advance: true, discuss: true, email: "ravi@example.com", phone: "98765 43210" });
  // and it joins the list below, ready to be discussed
  expect(await screen.findByTestId("my-request-r1")).toHaveTextContent("Custom made");
});

test("five photos at most, and one that fails says so", async () => {
  let n = 0;
  server.routes["POST /requests/photos"] = () => (++n === 2 ? fail("That photo is too large.") : { url: `/api/uploads/p${n}.jpg` });
  page();
  await userEvent.upload(screen.getByTestId("request-photos"), [pic("a.jpg"), pic("b.jpg")]);
  expect(await screen.findByText("b.jpg: That photo is too large.")).toBeInTheDocument();
  await userEvent.upload(screen.getByTestId("request-photos"), ["c", "d", "e", "f", "g"].map((x) => pic(`${x}.jpg`)));
  expect(await screen.findByText(/only the first 4/)).toBeInTheDocument();
  await waitFor(() => expect(screen.queryByTestId("request-photos")).toBeNull());
});

test("a shopper opens the request a notification was about, and answers with a picture", async () => {
  signIn("customer");
  server.routes["POST /requests/mine"] = [DOOR, LAMP];
  const u = userEvent.setup();
  page("?request=r1");
  const mine = within(await screen.findByTestId("my-request-r1"));
  expect(mine.getByText("Like this?")).toBeInTheDocument();
  expect(mine.getAllByAltText("Sent with this, 1 of 1")).toHaveLength(2);
  await waitFor(() => expect(called("POST", "/notifications/read")[0].body).toEqual({ request_ids: ["r1"], upto: at }));
  server.routes["POST /requests/r1/messages"] = fail("Please try again in a while.", 429);
  await u.type(mine.getByTestId("say-r1"), "Bigger");
  await u.upload(mine.getByTestId("say-r1-photos"), pic("s.jpg"));
  await mine.findByAltText("To send, 1");
  await u.click(mine.getByTestId("say-send-r1"));
  expect(await mine.findByRole("alert")).toHaveTextContent("try again");
  expect(mine.getByTestId("say-r1")).toHaveValue("Bigger");
  server.routes["POST /requests/r1/messages"] = ({ body }) => ({ ...DOOR, messages: [...DOOR.messages, line("z", "customer", `${body.text}!`, body.photos)] });
  await u.click(mine.getByTestId("say-send-r1"));
  expect(await mine.findByText("Bigger!")).toBeInTheDocument();
  expect(mine.getByTestId("say-r1")).toHaveValue("");
  await u.click(screen.getByText("Brass lamp"));
  expect(screen.queryByText("Bigger!")).toBeNull();
  expect(screen.getByTestId("my-request-r2")).toHaveTextContent("Waiting for our team");
  await u.click(within(screen.getByTestId("my-request-r2")).getAllByRole("button")[0]);
  expect(screen.queryByTestId("say-r2")).toBeNull();
  // Whoever uses this browser next sees none of it
  act(() => window.dispatchEvent(new CustomEvent(FORGET)));
  expect(screen.queryByTestId("my-requests")).toBeNull();
});

test("a guest who has asked nothing isn't looked up, and the list keeps itself fresh", async () => {
  jest.useFakeTimers();
  page();
  await act(async () => {});
  expect(called("POST", "/requests/mine")).toHaveLength(0);
  localStorage.setItem("ao_requests", JSON.stringify(["r2"]));
  server.routes["POST /requests/mine"] = [LAMP];
  await act(async () => jest.advanceTimersByTime(20000));
  expect(called("POST", "/requests/mine")[0].body).toEqual({ request_ids: ["r2"] });
  expect(screen.getByTestId("my-request-r2")).toBeInTheDocument();
});

test("the menu leads to it", async () => {
  const close = jest.fn();
  renderAt(<SideMenu open setOpen={close} tab="categories" setTab={() => {}} />);
  const link = await screen.findByTestId("menu-requests");
  // It comes after every category
  expect((await screen.findByTestId("menu-categories")).compareDocumentPosition(link)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  expect(link).toHaveAttribute("href", "/special-requests");
  await userEvent.click(link);
  expect(close).toHaveBeenCalledWith(false);
});

test("large photos are made smaller, and unreadable ones left for the server to refuse", async () => {
  const file = pic("big.png");
  expect(await shrink(file)).toBe(file);
  global.createImageBitmap = jest.fn().mockResolvedValue({ width: 3600, height: 1800 });
  const drawn = jest.fn();
  jest.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ fillRect: jest.fn(), drawImage: drawn });
  const out = jest.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((done) => done(new Blob(["s"])));
  expect(await shrink(file)).toMatchObject({ name: "photo.jpg", type: "image/jpeg" });
  expect(drawn.mock.calls[0].slice(1)).toEqual([0, 0, 1800, 900]);
  out.mockImplementation((done) => done(null));
  expect(await shrink(file)).toBe(file);
  jest.restoreAllMocks();
});

test("dates are the shopper's own", () => expect(today(new Date(2026, 0, 5))).toBe("2026-01-05"));

test("come from a piece in the shop, it is already filled in, once", async () => {
  server.routes["POST /requests"] = { ok: true, id: "r1", message: "Sent to our team." };
  server.routes["POST /requests/mine"] = [];
  const u = userEvent.setup();
  page("?product=White+Jamdani&category=jamdani");
  expect(await screen.findByTestId("request-product")).toHaveValue("White Jamdani");
  await waitFor(() => expect(screen.getByTestId("request-item")).toHaveValue("jamdani"));
  await u.type(screen.getByLabelText("Mobile number"), "98765 43210");
  await u.type(screen.getByLabelText("Email address"), "ravi@example.com");
  await u.click(screen.getByTestId("request-send"));
  expect(await screen.findByTestId("request-sent")).toBeInTheDocument();
  expect(called("POST", "/requests")[0].body).toMatchObject({ product: "White Jamdani", category: "jamdani" });
  await u.click(screen.getByTestId("request-again"));
  expect(screen.getByTestId("request-product")).toHaveValue("");
});
