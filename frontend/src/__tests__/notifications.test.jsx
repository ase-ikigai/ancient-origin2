import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderAt, signIn, CATS } from "@/test-utils/render";
import { BoutiqueHeader } from "@/components/site/BoutiqueHeader";
import { SupportChat } from "@/components/site/SupportChat";
import { useAuth } from "@/context/AuthContext";

jest.mock("@/lib/api", () => require("@/test-utils/mockApi").apiModule());
const { server, called } = require("@/test-utils/mockApi");

const note = (over) => ({ id: "n1", kind: "request", source: "r1", about: "A carved elephant", text: "We have one.", at: "2026-12-22T05:30:00Z", read: false, ...over });
const header = (extra = null) => renderAt(<><BoutiqueHeader />{extra}<p>Elsewhere</p></>, { route: "/store" });
const bell = () => screen.getByTestId("nav-notifications");

beforeEach(() => Object.assign(server.routes, { "GET /categories": CATS, "POST /notifications/read": { ok: true } }));
afterEach(() => {
  jest.useRealTimers();
  Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
});

test("someone who has asked nothing has an empty box, and nothing is looked up", async () => {
  localStorage.setItem("ao_requests", "not json");
  header();
  await screen.findByTestId("nav-signin");
  await userEvent.click(bell());
  expect(screen.getByTestId("notifications-box")).toHaveTextContent("Nothing yet");
  expect(called("POST", "/notifications")).toHaveLength(0);
  await userEvent.click(screen.getByRole("button", { name: "Close notifications" }));
  expect(screen.queryByTestId("notifications-box")).toBeNull();
});

test("a guest reads the reply to their request, once as new", async () => {
  localStorage.setItem("ao_requests", JSON.stringify(["r1"]));
  server.routes["POST /notifications"] = [note(), note({ id: "n0", text: "Which size?", at: "2026-12-21T05:30:00Z", read: true })];
  const u = userEvent.setup();
  header();
  expect(await screen.findByTestId("notifications-count")).toHaveTextContent("1");
  expect(bell()).toHaveAccessibleName("Notifications, 1 new");
  expect(called("POST", "/notifications")[0].body).toEqual({ chat_ids: [], request_ids: ["r1"] });
  await u.click(bell());
  expect(screen.getByTestId("notification-n1")).toHaveTextContent(/New.*You asked: A carved elephant.*We have one\./);
  expect(screen.getByTestId("notification-n0")).not.toHaveTextContent("New");
  expect(screen.queryByTestId("notifications-count")).toBeNull();
  expect(called("POST", "/notifications/read").map((c) => c.body)).toEqual([{ chat_ids: [], request_ids: ["r1"], upto: "2026-12-22T05:30:00Z" }]);
  fireEvent.mouseDown(screen.getByTestId("notification-n1"));
  fireEvent.keyDown(document, { key: "a" });
  expect(screen.getByTestId("notifications-box")).toBeInTheDocument();
  fireEvent.mouseDown(screen.getByText("Elsewhere"));
  expect(screen.queryByTestId("notifications-box")).toBeNull();
  await u.click(bell());
  expect(screen.getByTestId("notification-n1")).not.toHaveTextContent("New");
  fireEvent.keyDown(document, { key: "Escape" });
  expect(screen.queryByTestId("notifications-box")).toBeNull();
});

test("someone signed in opens the box from their account, and carries on the chat it came from", async () => {
  signIn("customer");
  const reply = { id: "m2", role: "owner", text: "Yes, two.", at: "2026-12-22T05:30:00Z" };
  Object.assign(server.routes, {
    "POST /notifications": [note({ kind: "chat", source: "c9", about: "Any urlis?", text: "Yes, two." })],
    "GET /support": { enabled: true }, "GET /support/chat/c9": { id: "c9", waiting: false, needs: [], messages: [reply] },
  });
  const u = userEvent.setup();
  header(<SupportChat />);
  await screen.findByTestId("notifications-count");
  await u.click(await screen.findByTestId("nav-account"));
  await u.click(await screen.findByText("Notifications"));
  await u.click(await screen.findByTestId("notification-chat-n1"));
  expect(screen.queryByTestId("notifications-box")).toBeNull();
  expect(localStorage.getItem("ao_chat")).toBe("c9");
  expect(await screen.findByTestId("chat-owner")).toHaveTextContent("Yes, two.");
  // Reading it in the chat counts as reading it
  await waitFor(() => expect(called("POST", "/notifications/read").pop().body).toEqual({ chat_ids: ["c9"], upto: reply.at }));
});

test("it looks again every half minute, but not while the page is hidden", async () => {
  jest.useFakeTimers();
  localStorage.setItem("ao_requests", JSON.stringify(["r1"]));
  server.routes["POST /notifications"] = [];
  header();
  await act(async () => {});
  const before = called("POST", "/notifications").length;
  await act(async () => jest.advanceTimersByTime(30000));
  expect(called("POST", "/notifications")).toHaveLength(before + 1);
  Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
  await act(async () => jest.advanceTimersByTime(30000));
  expect(called("POST", "/notifications")).toHaveLength(before + 1);
});

describe("when somebody signs in or out", () => {
  let auth;
  const Grab = () => {
    auth = useAuth();
    return null;
  };
  const msg = (role, text) => ({ id: text, role, text, at: "2026-12-22T05:30:00Z" });
  const asha = { id: "asha", role: "customer", name: "Asha", email: "asha@example.com" };
  const chats = { g1: "For the guest", a1: "For Asha" };
  beforeEach(() => {
    Object.assign(server.routes, {
      "GET /support": { enabled: true }, "POST /auth/login": { token: "t", user: asha }, "POST /support/mine": { chat_id: "a1" },
      "POST /notifications": () => (localStorage.getItem("ao_token") ? [note({ id: "na", text: "For Asha" })] : [note({ id: "ng", text: "For the guest" })]),
      ...Object.fromEntries(Object.entries(chats).map(([id, text]) => [`GET /support/chat/${id}`, { id, waiting: false, needs: [], messages: [msg("owner", text)] }])),
    });
    localStorage.setItem("ao_chat", "g1");
    localStorage.setItem("ao_requests", JSON.stringify(["r1"]));
  });

  test("each sees only their own replies, in the box and in the chat", async () => {
    const u = userEvent.setup();
    header(<><SupportChat /><Grab /></>);
    await screen.findByTestId("notifications-count");
    await u.click(bell());
    expect(screen.getByTestId("notifications-box")).toHaveTextContent("For the guest");
    await act(async () => { await auth.login("asha@example.com", "pw"); });
    expect(called("POST", "/support/mine")[0].body).toEqual({ chat_ids: ["g1"] });
    await waitFor(() => expect(screen.getByTestId("notifications-box")).toHaveTextContent("For Asha"));
    expect(screen.getByTestId("notifications-box")).not.toHaveTextContent("For the guest");
    expect([localStorage.getItem("ao_chat"), localStorage.getItem("ao_requests")]).toEqual(["a1", null]);
    await u.click(await screen.findByText("Our team replied"));
    expect(await screen.findByTestId("chat-owner")).toHaveTextContent("For Asha");
    // Signed out, nothing of hers is left
    await act(async () => auth.logout());
    expect(screen.queryByTestId("chat-panel")).toBeNull();
    expect(screen.getByTestId("chat-open")).toHaveTextContent("Ask us");
    expect(localStorage.getItem("ao_chat")).toBeNull();
    await u.click(bell());
    if (!screen.queryByTestId("notifications-box")) await u.click(bell());
    expect(screen.getByTestId("notifications-box")).toHaveTextContent("Nothing yet");
  });

  test("an answer still on its way to the last person is dropped", async () => {
    localStorage.removeItem("ao_chat");
    const held = {};
    const hold = (k) => () => new Promise((ok, no) => { held[k] = { ok, no }; });
    Object.assign(server.routes, { "POST /notifications": hold("notes"), "POST /support/chat": hold("say"), "POST /support/mine": hold("mine") });
    header(<><SupportChat /><Grab /></>);
    const say = async () => {
      fireEvent.click(await screen.findByTestId("chat-open"));
      fireEvent.change(screen.getByTestId("chat-input"), { target: { value: "Hello" } });
      fireEvent.click(screen.getByTestId("chat-send"));
    };
    await say();
    await act(async () => { await auth.login("asha@example.com", "pw"); });
    const first = { ...held };
    await act(async () => { first.say.ok({ id: "g2", waiting: false, needs: [], messages: [msg("owner", "Late")] }); });
    await say();
    await act(async () => auth.logout());
    await act(async () => {
      held.say.no(new Error("late"));
      held.mine.ok({ chat_id: "a1" });
      held.notes.ok([note()]);
    });
    expect(localStorage.getItem("ao_chat")).toBeNull();
    expect(screen.queryByTestId("notifications-count")).toBeNull();
    fireEvent.click(screen.getByTestId("chat-open"));
    expect(screen.queryByTestId("chat-owner")).toBeNull();
    expect(screen.queryByTestId("chat-error")).toBeNull();
  });
});
