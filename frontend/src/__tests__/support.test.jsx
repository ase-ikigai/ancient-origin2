import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AfterSignIn, renderAt, signIn, CATS } from "@/test-utils/render";
import { SupportChat } from "@/components/site/SupportChat";
import AdminPortal from "@/pages/AdminPortal";
import Search from "@/pages/Search";

jest.mock("@/lib/api", () => require("@/test-utils/mockApi").apiModule());
const { server, fail, called } = require("@/test-utils/mockApi");

const at = "2026-12-22T05:30:00Z";
const line = (id, role, text, extra) => ({ id, role, text, at, ...extra });
const onScreen = (state) => Object.defineProperty(document, "visibilityState", { value: state, configurable: true });

afterEach(() => {
  jest.useRealTimers();
  onScreen("visible");
});

describe("the chat on the shop", () => {
  const VASE = { id: "p1", name: "Neel Vase", price: 1850, image_url: "/demo/neel-floral-vase.jpg" };

  test("asks, and shows pieces", async () => {
    const u = userEvent.setup();
    let answer;
    server.routes["GET /support"] = { enabled: true };
    server.routes["POST /support/chat"] = () => new Promise((r) => { answer = r; });
    renderAt(<SupportChat />, { route: "/store" });
    await u.click(await screen.findByTestId("chat-open"));
    expect(screen.getByTestId("chat-input")).toHaveFocus();
    expect(screen.getByTestId("chat-send")).toBeDisabled();
    await u.click(screen.getAllByTestId("chat-starter")[0]);
    expect(await screen.findByTestId("chat-typing")).toBeInTheDocument();
    // One message at a time
    await u.type(screen.getByTestId("chat-input"), "And red{Enter}");
    expect(called("POST", "/support/chat")).toHaveLength(1);
    await act(async () => answer({ id: "c1", waiting: true, messages: [line("1", "customer", "Hi"), line("2", "assistant", "These?", { items: [VASE, { ...VASE, id: "p2", image_url: "" }] })] }));
    expect(screen.getByTestId("chat-item-p1")).toHaveTextContent("₹1,850");
    expect(localStorage.getItem("ao_chat")).toBe("c1");
    await u.click(screen.getByTestId("chat-item-p1"));
    expect(screen.getByTestId("location")).toHaveTextContent("/saree/p1");
    expect(screen.queryByTestId("chat-panel")).toBeNull();
  });

  test("a guest says how to reach them before a question goes to support", async () => {
    const u = userEvent.setup();
    const asked = [line("1", "customer", "Do you ship abroad?"), line("2", "assistant", "Please give us your email address and contact number below.")];
    Object.assign(server.routes, {
      "GET /support": { enabled: true }, "POST /support/chat": { id: "c1", waiting: true, needs: ["email", "phone"], messages: asked },
      "POST /support/chat/c1/contact": fail("Enter a valid phone number", 422),
    });
    renderAt(<SupportChat />, { route: "/store" });
    await u.click(await screen.findByTestId("chat-open"));
    await u.type(screen.getByTestId("chat-input"), "Do you ship abroad?{Enter}");
    await u.type(await screen.findByLabelText("Email address"), "ravi@example.com");
    await u.type(screen.getByLabelText("Contact number"), "98450 00000");
    await u.click(screen.getByTestId("chat-contact-send"));
    expect(await screen.findByTestId("chat-contact-problem")).toHaveTextContent("valid phone number");
    server.routes["POST /support/chat/c1/contact"] = { id: "c1", waiting: true, needs: [], messages: [...asked, line("3", "assistant", "We have sent your request/clarification to the support team.")] };
    await u.click(screen.getByTestId("chat-contact-send"));
    expect(await screen.findByText(/We have sent your request/)).toBeInTheDocument();
    expect(called("POST", "/support/chat/c1/contact")[1].body).toEqual({ email: "ravi@example.com", phone: "98450 00000" });
    expect(screen.queryByTestId("chat-contact")).toBeNull();
    expect(screen.queryByTestId("chat-waiting")).toBeNull();
  });

  test("a message to the team while they're in the chat says it has arrived", async () => {
    server.routes["GET /support"] = { enabled: true };
    localStorage.setItem("ao_chat", "c1");
    server.routes["GET /support/chat/c1"] = { id: "c1", waiting: true, needs: [], messages: [line("1", "owner", "Which colour?"), line("2", "customer", "Red")] };
    renderAt(<SupportChat />, { route: "/store" });
    await userEvent.click(await screen.findByTestId("chat-open"));
    expect(await screen.findByTestId("chat-waiting")).toHaveTextContent("Our support team has your message");
  });

  test.each([
    ["", /^Please don't share/],
    ["Claude", /^Answers are written by AI \(Claude\) and can be wrong\. Please/],
    ["Google Gemini", /^Answers are written by AI \(Google Gemini\) and can be wrong\. Google may use chats/],
  ])("it says who writes the answers: %s", async (ai, notice) => {
    server.routes["GET /support"] = { enabled: true, ai };
    renderAt(<SupportChat />, { route: "/store" });
    await userEvent.click(await screen.findByTestId("chat-open"));
    expect(screen.getByTestId("chat-notice")).toHaveTextContent(notice);
  });

  test("a message that fails to send isn't lost", async () => {
    const u = userEvent.setup();
    server.routes["GET /support"] = { enabled: true };
    server.routes["POST /support/chat"] = fail("That's a lot of messages.", 429);
    renderAt(<SupportChat />, { route: "/store" });
    await u.click(await screen.findByTestId("chat-open"));
    await u.type(screen.getByTestId("chat-input"), "A lamp{Enter}");
    expect(await screen.findByTestId("chat-error")).toHaveTextContent("a lot of messages");
    expect(screen.getByTestId("chat-input")).toHaveValue("A lamp");
    fireEvent.submit(screen.getByTestId("chat-input").closest("form"));
    await waitFor(() => expect(called("POST", "/support/chat")).toHaveLength(2));
    fireEvent.keyDown(screen.getByTestId("chat-panel"), { key: "a" });
    fireEvent.keyDown(screen.getByTestId("chat-panel"), { key: "Escape" });
    expect(screen.queryByTestId("chat-panel")).toBeNull();
  });

  test("the owner's reply is found while the chat is closed, and shown when it opens", async () => {
    jest.useFakeTimers();
    localStorage.setItem("ao_chat", "c1");
    server.routes["GET /support"] = { enabled: true };
    server.routes["GET /support/chat/c1"] = { id: "c1", waiting: true, messages: [line("1", "customer", "Hi")] };
    renderAt(<SupportChat />, { route: "/store" });
    expect(await screen.findByText("Ask us")).toBeInTheDocument();
    server.routes["GET /support/chat/c1"] = { id: "c1", waiting: false, messages: [line("1", "customer", "Hi"), line("2", "owner", "Yes, we can")] };
    onScreen("hidden");
    await act(async () => { jest.advanceTimersByTime(30000); });
    expect(called("GET", "/support/chat/c1")).toHaveLength(1);
    onScreen("visible");
    await act(async () => { jest.advanceTimersByTime(30000); });
    fireEvent.click(await screen.findByText("Our team replied"));
    expect(screen.getByTestId("chat-owner")).toHaveTextContent("From our support teamYes, we can");
    fireEvent.click(screen.getByTestId("chat-close"));
    expect(screen.getByText("Ask us")).toBeInTheDocument();
  });

  test("a deleted chat starts afresh, a failed look-up doesn't", async () => {
    server.routes["GET /support"] = { enabled: true };
    localStorage.setItem("ao_chat", "c1");
    server.routes["GET /support/chat/c1"] = fail("down", 500);
    const { unmount } = renderAt(<SupportChat />, { route: "/store" });
    await screen.findByTestId("chat-open");
    expect(localStorage.getItem("ao_chat")).toBe("c1");
    unmount();
    server.routes["GET /support/chat/c1"] = fail("Chat not found", 404);
    renderAt(<SupportChat />, { route: "/store" });
    await waitFor(() => expect(localStorage.getItem("ao_chat")).toBeNull());
  });

  test.each([["/admin", true], ["/", true], ["/store", false]])("isn't shown on %s when enabled is %s", async (route, enabled) => {
    server.routes["GET /support"] = { enabled };
    renderAt(<SupportChat />, { route });
    await waitFor(() => expect(called("GET", "/support")).toHaveLength(1));
    expect(screen.queryByTestId("chat-open")).toBeNull();
  });

  test("a search that finds nothing offers to ask for it", async () => {
    const u = userEvent.setup();
    Object.assign(server.routes, { "GET /support": { enabled: true }, "GET /products": [], "GET /categories": CATS });
    renderAt(<><Search /><SupportChat /></>, { route: "/search?q=brass+lamp" });
    await screen.findByTestId("chat-open");
    await u.click(await screen.findByTestId("search-ask"));
    expect(screen.getByTestId("chat-input")).toHaveValue("I'm looking for brass lamp. Can you help me find it?");
    act(() => { require("@/lib/chat").openChat(); });
    expect(screen.getByTestId("chat-input")).toHaveValue("I'm looking for brass lamp. Can you help me find it?");
  });
});

describe("the owner's side", () => {
  const chat = (over) => ({ id: "c1", name: "Ravi", contact: { email: "ravi@example.com", phone: "+91 98450 00000" }, waiting: true, unread: true, summary: "Wants a brass lamp.", updated_at: at, messages: [line("1", "customer", "A lamp?"), line("2", "assistant", "I'll ask")], ...over });
  const SETTINGS = { enabled: true, notify_email: "", default_email: "owner@example.com", ai: false, ai_name: "", key_last4: "", key_from_server: false, email_ready: false };

  function open(query, over = {}) {
    signIn("admin");
    Object.assign(server.routes, {
      "GET /admin/admins": [{ id: "owner", name: "Owner", main: true, me: true }], "GET /orders": [], "GET /orders/unread": { count: 0 }, "GET /activity": [], "GET /portal/products": [], "GET /categories": CATS,
      "GET /admin/support/chats": [chat(), chat({ id: "c2", name: "", contact: {}, waiting: false, unread: false, summary: "" })], ...over,
    });
    return renderAt(<AdminPortal />, { route: `/admin?view=support${query}` });
  }

  test("reads a chat, replies and marks it answered", async () => {
    const u = userEvent.setup();
    open("", {
      "POST /admin/support/chats/c1/read": chat({ unread: false }),
      "POST /admin/support/chats/c1/reply": ({ body }) => chat({ unread: false, messages: [line("3", "owner", body.text)] }),
      "POST /admin/support/chats/c1/done": chat({ unread: false, waiting: false }),
    });
    expect(await screen.findByTestId("support-row-c1")).toHaveTextContent("Waiting for you");
    expect(screen.getByTestId("support-row-c1")).toHaveTextContent("ravi@example.com, +91 98450 00000, Guest");
    expect(screen.getByTestId("support-row-c2")).toHaveTextContent("A customer");
    await u.click(screen.getByTestId("support-row-c1"));
    expect(screen.getByTestId("support-summary")).toHaveTextContent("Wants a brass lamp.");
    expect(screen.getByText("+91 98450 00000")).toHaveAttribute("href", "tel:+919845000000");
    await u.type(screen.getByTestId("support-reply"), "We can make one");
    await u.click(screen.getByTestId("support-send"));
    expect(await screen.findByText("We can make one")).toBeInTheDocument();
    expect(screen.getByTestId("support-reply")).toHaveValue("");
    await u.click(screen.getByTestId("support-done-c1"));
    await waitFor(() => expect(screen.queryByTestId("support-done-c1")).toBeNull());
    await u.click(screen.getByText("Back to all customers"));
    expect(screen.getByTestId("support-list")).toBeInTheDocument();
  });

  test("item requests show who asked, and can be marked and deleted", async () => {
    const u = userEvent.setup();
    const ask = { at, message: "An elephant", name: "", email: "ravi@example.com", phone: "98450 00000", user_id: null, replies: [], category: "Handloom/Textiles > Sarees", state: "", done: false, emailed: true };
    let list = [{ ...ask, id: "r1" }, { ...ask, id: "r2", name: "Asha", email: "asha@example.com", phone: "", user_id: "asha", category: "", state: "Goa", done: true, emailed: false }];
    open("&tab=requests", {
      "GET /admin/support/requests": () => list,
      "PATCH /admin/support/requests/*": ({ url, body }) => { list = list.map((r) => (url.endsWith(r.id) ? { ...r, ...body } : r)); return {}; },
      "DELETE /admin/support/requests/*": ({ url }) => { list = list.filter((r) => !url.endsWith(r.id)); return { ok: true }; },
    });
    const guest = await screen.findByTestId("request-r1");
    expect(guest).toHaveTextContent("Guest");
    expect(guest).toHaveTextContent("Looking in Handloom/Textiles › SareesAn elephant");
    expect(within(guest).getByRole("link", { name: "98450 00000" })).toHaveAttribute("href", "tel:9845000000");
    expect(guest).not.toHaveTextContent("couldn't be emailed");
    const known = screen.getByTestId("request-r2");
    for (const part of ["Asha", "asha@example.com", "Has an account", "Looking in Goa", "Answered", "couldn't be emailed"]) expect(known).toHaveTextContent(part);
    await u.click(screen.getByTestId("request-done-r1"));
    await waitFor(() => expect(screen.getByTestId("request-done-r1")).toHaveTextContent("Mark as waiting"));
    await u.click(screen.getByTestId("request-done-r2"));
    await waitFor(() => expect(screen.getByTestId("request-done-r2")).toHaveTextContent("Mark as answered"));
    // A reply goes to their notifications; one that can't be sent stays in the box
    server.routes["POST /admin/support/requests/r1/reply"] = fail("down", 500);
    await u.type(screen.getByTestId("request-reply-r1"), "We have one");
    await u.click(screen.getByTestId("request-send-r1"));
    await waitFor(() => expect(screen.getByTestId("request-send-r1")).toBeEnabled());
    expect(screen.getByTestId("request-reply-r1")).toHaveValue("We have one");
    server.routes["POST /admin/support/requests/r1/reply"] = ({ body }) => { list = list.map((r) => (r.id === "r1" ? { ...r, done: true, replies: [{ id: "a1", at, text: body.text }] } : r)); return {}; };
    await u.click(screen.getByTestId("request-send-r1"));
    await waitFor(() => expect(screen.getByTestId("request-r1")).toHaveTextContent(/Support.*We have one/));
    expect(screen.getByTestId("request-reply-r1")).toHaveValue("");
    window.confirm.mockReturnValueOnce(false);
    await u.click(screen.getByTestId("request-delete-r1"));
    expect(called("DELETE", "/admin/support/requests/r1")).toHaveLength(0);
    await u.click(screen.getByTestId("request-delete-r1"));
    await waitFor(() => expect(screen.queryByTestId("request-r1")).toBeNull());
    await u.click(screen.getByTestId("request-delete-r2"));
    expect(await screen.findByText(/No requests yet/)).toBeInTheDocument();
  });

  test("a guest who asked before notifications existed can only be written to", async () => {
    open("&tab=requests", { "GET /admin/support/requests": [{ id: "old", at, message: "A lamp", name: "", email: "ravi@example.com", phone: "", user_id: null, category: "", state: "", done: false, emailed: true }] });
    expect(await screen.findByTestId("request-old")).toHaveTextContent("answer them by email or phone");
    expect(screen.queryByTestId("request-reply-old")).toBeNull();
  });

  test("failures keep the reply, and deleting asks first", async () => {
    const u = userEvent.setup();
    open("&chat=c2", { "POST /admin/support/chats/c2/reply": fail("down", 500), "DELETE /admin/support/chats/c2": { ok: true } });
    expect(await screen.findByText(/No contact details/)).toBeInTheDocument();
    await u.type(screen.getByTestId("support-reply"), "Hello");
    await u.click(screen.getByTestId("support-send"));
    await waitFor(() => expect(called("POST", "/admin/support/chats/c2/reply")).toHaveLength(1));
    expect(screen.getByTestId("support-reply")).toHaveValue("Hello");
    window.confirm.mockReturnValueOnce(false);
    await u.click(screen.getByTestId("support-delete-c2"));
    expect(called("DELETE", "/admin/support/chats/c2")).toHaveLength(0);
    server.routes["GET /admin/support/chats"] = [];
    await u.click(screen.getByTestId("support-delete-c2"));
    expect(await screen.findByText(/No chats yet/)).toBeInTheDocument();
  });

  test("everything one customer wrote is one thread, with how to reach them", async () => {
    const u = userEvent.setup();
    const asha = { user_id: "asha", name: "Asha", contact: { email: "asha@example.com", phone: "90000 11111" } };
    const ask = { id: "r1", at: "2026-12-22T06:00:00Z", message: "An elephant", name: "Asha", email: "asha@example.com", phone: "90000 11111", user_id: "asha", replies: [{ id: "a0", at: "2026-12-22T07:00:00Z", text: "Looking", by: "Meera" }], category: "Wood", state: "", done: false, emailed: true };
    let asks = [ask, { ...ask, id: "old", user_id: null, name: "", email: "RAVI@example.com", phone: "", replies: undefined, message: "A lamp stand" }];
    open("", {
      "GET /admin/support/chats": [chat({ ...asha, waiting: false, unread: false }), chat({ id: "c2" }), chat({ id: "c3", contact: { email: "asha@example.com" }, name: "", waiting: false, unread: false }), chat({ id: "c4", contact: { phone: "+91 98450 00000" }, waiting: false, unread: false }), chat({ id: "c5", contact: { phone: "9845000000" }, waiting: false, unread: false })],
      "GET /admin/support/requests": () => asks, "POST /admin/support/chats/c2/read": fail("down", 500),
      "POST /admin/support/requests/r1/reply": ({ body }) => { asks = asks.map((r) => (r.id === "r1" ? { ...r, done: true, replies: [{ id: "a1", at, text: body.text, by: "Meera" }] } : r)); return {}; },
      "PATCH /admin/support/requests/old": () => { asks = asks.map((r) => ({ ...r, done: true })); return {}; }, "DELETE /admin/support/requests/*": ({ url }) => { asks = asks.filter((r) => !url.endsWith(r.id)); return {}; },
      "POST /admin/support/chats/c1/reply": ({ body }) => chat({ ...asha, waiting: false, unread: false, messages: [line("9", "owner", body.text, { by: "Kiran" })] }),
    });
    // Asha's account, the guest Ravi, a guest who typed Asha's address, and one phone number written two ways
    const row = await screen.findByTestId("support-row-r1");
    await waitFor(() => expect(screen.getByTestId("support-list").children).toHaveLength(4));
    expect(row).toHaveTextContent("Asha (2 conversations)");
    expect(row).toHaveTextContent("asha@example.com, 90000 11111, Has an account");
    await u.click(row);
    expect(screen.getByRole("link", { name: "90000 11111" })).toHaveAttribute("href", "tel:9000011111");
    expect(screen.getByRole("link", { name: "asha@example.com" })).toHaveAttribute("href", "mailto:asha@example.com");
    expect(screen.getByTestId("conversation-r1")).toHaveTextContent(/Item request: Wood.*An elephant.*Meera, .*Looking/);
    // What is waiting is answered first; another conversation can be picked
    expect(screen.getByTestId("support-about")).toHaveValue("r1");
    await u.type(screen.getByTestId("support-reply"), "Found one");
    await u.click(screen.getByTestId("support-send"));
    expect(await within(screen.getByTestId("conversation-r1")).findByText("Found one")).toBeInTheDocument();
    await u.selectOptions(screen.getByTestId("support-about"), "c1");
    await u.type(screen.getByTestId("support-reply"), "And a lamp");
    await u.click(screen.getByTestId("support-send"));
    expect(await screen.findByText(/^Kiran, /)).toBeInTheDocument();
    // Deleting one conversation leaves the rest of the thread open
    await u.click(screen.getByTestId("support-delete-c1"));
    expect(screen.getByTestId("support-chat")).toBeInTheDocument();
    await u.click(screen.getByText("Back to all customers"));
    await u.click(screen.getByTestId("support-row-old"));
    expect(screen.getByTestId("conversation-old")).toHaveTextContent("answer them by email or phone");
    expect(screen.queryByTestId("support-about")).toBeNull();
    await u.click(screen.getByTestId("support-done-old"));
    await waitFor(() => expect(screen.queryByTestId("support-done-old")).toBeNull());
    await u.click(screen.getByTestId("support-delete-old"));
    await waitFor(() => expect(screen.queryByTestId("conversation-old")).toBeNull());
    expect(await screen.findByTestId("conversation-c2")).toBeInTheDocument();
  });

  test("a waiting chat that can't be closed or deleted stays", async () => {
    const u = userEvent.setup();
    open("&chat=c1");
    await u.click(await screen.findByTestId("support-done-c1"));
    await u.click(screen.getByTestId("support-delete-c1"));
    await waitFor(() => expect(called("DELETE", "/admin/support/chats/c1")).toHaveLength(1));
    expect(screen.getByTestId("support-done-c1")).toBeInTheDocument();
  });

  test("the workspace only looks for new chats while it's on screen", async () => {
    jest.useFakeTimers();
    open("");
    await screen.findByTestId("support-list");
    const before = called("GET", "/admin/support/chats").length;
    onScreen("hidden");
    await act(async () => { jest.advanceTimersByTime(25000); });
    expect(called("GET", "/admin/support/chats")).toHaveLength(before);
  });

  test("answering a question it missed teaches it, and entries can be edited and deleted", async () => {
    const u = userEvent.setup();
    let asked = [{ id: "q1", question: "Do you gift wrap?", count: 3 }, { id: "q2", question: "Ship abroad?", count: 1 }];
    open("&tab=knowledge", {
      "GET /admin/knowledge": [{ id: "k1", question: "What is Dhokra?", answer: "Metal casting" }],
      "GET /admin/support/questions": () => asked,
      "POST /admin/knowledge": ({ body }) => { asked = asked.filter((q) => q.id !== body.question_id); return body; },
      "DELETE /admin/support/questions/q2": { ok: true }, "PATCH /admin/knowledge/k1": {}, "DELETE /admin/knowledge/k1": { ok: true },
    });
    expect(await screen.findByTestId("asked-q1")).toHaveTextContent("asked 3 times");
    await u.click(screen.getByTestId("answer-q1"));
    await u.click(screen.getByText("Cancel"));
    await u.click(screen.getByTestId("answer-q1"));
    const form = screen.getByTestId("answer-form");
    expect(within(form).getByLabelText("Question")).toHaveValue("Do you gift wrap?");
    await u.type(within(form).getByLabelText("Answer"), "Yes");
    await u.click(screen.getByTestId("answer-form-save"));
    await waitFor(() => expect(screen.queryByTestId("asked-q1")).toBeNull());
    expect(called("POST", "/admin/knowledge")[0].body).toEqual({ question: "Do you gift wrap?", answer: "Yes", question_id: "q1" });
    await u.click(screen.getByTestId("dismiss-q2"));
    await waitFor(() => expect(called("DELETE", "/admin/support/questions/q2")).toHaveLength(1));

    const add = screen.getByTestId("knowledge-form");
    await u.type(within(add).getByLabelText("Question"), "Returns?");
    await u.type(within(add).getByLabelText("Answer"), "Within 7 days");
    await u.click(screen.getByTestId("knowledge-form-save"));
    await waitFor(() => expect(within(add).getByLabelText("Question")).toHaveValue(""));

    await u.click(screen.getByTestId("edit-k1"));
    await u.click(screen.getByText("Cancel"));
    await u.click(screen.getByTestId("edit-k1"));
    await u.click(screen.getByTestId("edit-form-save"));
    await waitFor(() => expect(called("PATCH", "/admin/knowledge/k1")).toHaveLength(1));
    window.confirm.mockReturnValueOnce(false);
    await u.click(await screen.findByTestId("delete-k1"));
    await u.click(screen.getByTestId("delete-k1"));
    await waitFor(() => expect(called("DELETE", "/admin/knowledge/k1")).toHaveLength(1));
  });

  test("a failed save keeps what was written", async () => {
    const u = userEvent.setup();
    open("&tab=knowledge", { "POST /admin/knowledge": fail("down", 500) });
    const add = await screen.findByTestId("knowledge-form");
    await u.type(within(add).getByLabelText("Question"), "Returns?");
    await u.type(within(add).getByLabelText("Answer"), "Yes");
    await u.click(screen.getByTestId("knowledge-form-save"));
    await waitFor(() => expect(screen.getByTestId("knowledge-form-save")).toBeEnabled());
    expect(within(add).getByLabelText("Question")).toHaveValue("Returns?");
  });

  test("the key is pasted once, shown only by its ending, and can be removed", async () => {
    const u = userEvent.setup();
    let s = SETTINGS;
    open("", { "GET /admin/support/settings": () => s, "PUT /admin/support/settings": ({ body }) => { s = { ...s, ...body, ai: !body.remove_key, ai_name: body.remove_key ? "" : "Google Gemini", key_last4: "1234", api_key: undefined, email_ready: true }; return s; } });
    await u.click(await screen.findByTestId("support-tab-settings"));
    expect(await screen.findByTestId("support-ai")).toHaveTextContent("AI is off");
    expect(screen.getByRole("link", { name: "Google AI Studio" })).toHaveAttribute("href", "https://aistudio.google.com/apikey");
    expect(screen.queryByTestId("gemini-note")).toBeNull();
    expect(screen.getByTestId("support-email-state")).toHaveTextContent("isn't set up");
    await u.type(screen.getByTestId("support-key"), "sample-1234");
    await u.type(screen.getByTestId("support-email"), "me@example.com");
    await u.click(screen.getByTestId("support-enabled"));
    await u.click(screen.getByTestId("support-save"));
    await waitFor(() => expect(screen.getByTestId("support-ai")).toHaveTextContent("AI is on, with Google Gemini."));
    expect(screen.queryByTestId("gemini-steps")).toBeNull();
    expect(screen.getByTestId("gemini-note")).toHaveTextContent("Google may read chats");
    expect(called("PUT", "/admin/support/settings")[0].body).toEqual({ enabled: false, notify_email: "me@example.com", api_key: "sample-1234" });
    expect(screen.getByTestId("support-key")).toHaveValue("");
    expect(screen.getByTestId("support-key")).toHaveAttribute("placeholder", "Saved, ends 1234");
    expect(screen.getByTestId("support-email-state")).toHaveTextContent("emailed here straight away");
    await u.click(screen.getByTestId("support-remove-key"));
    await waitFor(() => expect(screen.getByTestId("support-ai")).toHaveTextContent("AI is off"));
    server.routes["PUT /admin/support/settings"] = fail("Claude didn't accept that API key.", 422);
    await u.click(screen.getByTestId("support-save"));
    await waitFor(() => expect(screen.getByTestId("support-save")).toBeEnabled());
  });

  test("other admins can look at the settings but not change them", async () => {
    open("&tab=settings", { "GET /admin/support/settings": { ...SETTINGS, ai: true, ai_name: "Claude", key_from_server: true }, "GET /admin/admins": [{ id: "x", name: "Owner", main: true }, { id: "owner", name: "Meera", me: true }] });
    expect(await screen.findByText("Only the main admin can change these.")).toBeInTheDocument();
    expect(screen.getByTestId("support-ai")).toHaveTextContent("set on the server");
    expect(screen.getByTestId("support-save")).toBeDisabled();
  });
});

test("a custom order shows its pictures and both sides, and is answered with a sketch", async () => {
  const at = "2026-12-22T05:30:00Z";
  signIn("admin");
  Object.assign(server.routes, {
    "GET /admin/support/chats": [], "POST /upload": { url: "/api/uploads/sketch.jpg" }, "POST /admin/support/requests/d1/reply": { id: "d1" },
    "GET /admin/support/requests": [{ id: "d1", kind: "custom", at, message: "Carved door", photos: ["/api/uploads/a.jpg"], name: "Asha", email: "asha@example.com", phone: "", user_id: "asha", category: "", state: "", done: false, emailed: true,
      replies: [{ id: "x", text: "Like this?", at, by: "Owner" }, { id: "y", role: "customer", text: "Bigger", photos: ["/api/uploads/b.jpg"], at }] }],
  });
  const { unmount } = renderAt(<AfterSignIn><AdminPortal /></AfterSignIn>, { route: "/admin?view=support&tab=requests" });
  const u = userEvent.setup();
  const card = await screen.findByTestId("request-d1");
  expect(card).toHaveTextContent(/Custom made.*SupportOwner, .*Like this\?.*Customer.*Bigger/);
  expect(card.querySelectorAll("img")).toHaveLength(2);
  await u.type(screen.getByTestId("request-reply-d1"), "And this?");
  await u.upload(screen.getByTestId("answer-d1-photos"), new File(["x"], "s.jpg", { type: "image/jpeg" }));
  await screen.findByAltText("To send, 1");
  await u.click(screen.getByTestId("request-send-d1"));
  await waitFor(() => expect(called("POST", "/admin/support/requests/d1/reply")[0].body).toEqual({ text: "And this?", photos: ["/api/uploads/sketch.jpg"] }));
  unmount();
  renderAt(<AfterSignIn><AdminPortal /></AfterSignIn>, { route: "/admin?view=support&chat=d1" });
  expect(await screen.findByTestId("conversation-d1")).toHaveTextContent("Custom order");
  expect(screen.getByTestId("conversation-d1")).toHaveTextContent(/Customer.*Bigger/);
});

test("who is talking is plain to see, and a chat is kept only if the owner says so", async () => {
  const at = "2026-12-22T05:30:00Z";
  const said = (role, text, over) => ({ id: role, role, text, at, ...over });
  const chat = { id: "c1", name: "Ravi", contact: {}, waiting: false, unread: false, summary: "", updated_at: at, messages: [said("customer", "A lamp?"), said("assistant", "I'll ask"), said("owner", "We have one", { by: "Meera" })] };
  signIn("admin");
  Object.assign(server.routes, { "GET /admin/support/requests": [], "GET /admin/support/chats": [chat], "POST /admin/support/chats/c1/keep": ({ body }) => ({ ...chat, keep: body.keep }) });
  const u = userEvent.setup();
  renderAt(<AfterSignIn><AdminPortal /></AfterSignIn>, { route: "/admin?view=support" });
  expect(await screen.findByTestId("support-life")).toHaveTextContent("deleted one day after their last message");
  await u.click(await screen.findByTestId("support-row-c1"));
  const labels = ["customer", "assistant", "owner"].map((r) => screen.getByTestId(`speaker-${r}`));
  expect(labels.map((l) => l.textContent)).toEqual(["Customer", "Assistant", "Support"]);
  expect(new Set(labels.map((l) => l.className)).size).toBe(3);
  expect(screen.getByText(/^Meera, /)).toBeInTheDocument();
  expect(screen.getByTestId("support-until-c1")).toHaveTextContent(/deleted on 23 Dec/);
  await u.click(screen.getByRole("switch", { name: "Keep chat" }));
  await waitFor(() => expect(screen.getByTestId("support-until-c1")).toHaveTextContent("stays until you delete it"));
  expect(called("POST", "/admin/support/chats/c1/keep")[0].body).toEqual({ keep: true });
  await u.click(screen.getByText("Back to all customers"));
  expect(screen.getByTestId("support-kept-c1")).toHaveTextContent("Kept");
  await u.click(screen.getByTestId("support-row-c1"));
  server.routes["POST /admin/support/chats/c1/keep"] = fail("down", 500);
  await u.click(screen.getByTestId("support-keep-c1"));
  await waitFor(() => expect(called("POST", "/admin/support/chats/c1/keep")).toHaveLength(2));
  expect(screen.getByTestId("support-until-c1")).toHaveTextContent("stays until you delete it");
});
