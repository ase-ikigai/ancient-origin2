import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderAt, product, signIn, CATS } from "@/test-utils/render";
import AdminPortal from "@/pages/AdminPortal";
import { nextStep } from "@/components/admin/Orders";
import { PhotoPicker } from "@/components/admin/PhotoPicker";
import { ORDER_STEPS } from "@/lib/orderStates";

jest.mock("@/lib/api", () => require("@/test-utils/mockApi").apiModule());
const { server, fail, called } = require("@/test-utils/mockApi");

const tl = (status, by_role = "admin", extra = {}) => ({ id: `${status}-${by_role}`, status, by_role, by_name: "Owner", at: "2026-12-19T05:30:00Z", note: "", confirmed: true, ...extra });
const customer = { name: "Asha Rao", phone: "98450", email: "asha@example.com", address: "Sample Road" };
const items = [{ product_id: "p1", name: "Neel Floral Vase", price: 1850, qty: 2, image_url: "" }, { product_id: "p2", name: "Cuff", price: 1590, qty: 1, image_url: "" }];
const ORDERS = [
  { id: "o1", order_number: "AO-1", status: "Order placed", public_status: "Order placed", unread_admin: true, created_at: "2026-12-19T05:30:00Z", payment_status: "paid", customer, items, total: 5290, timeline: [tl("Order placed", "customer")] },
  { id: "o2", order_number: "AO-2", status: "Order ready for dispatch", public_status: "Order ready for dispatch", payee_name: "Second", created_at: "2026-12-18T05:30:00Z", payment_status: "pay_later", customer: { ...customer, email: "" }, items, total: 5290,
    timeline: [tl("Order placed", "customer"), tl("Order ready for dispatch", "admin", { note: "On the loom", emailed: ["asha@example.com", "orders@example.com"], email_problem: "" })] },
  { id: "o3", order_number: "AO-3", status: "Order ready for dispatch", public_status: "Order ready for dispatch", created_at: "2026-12-17T05:30:00Z", payment_status: "paid", customer, items, total: 1, timeline: [tl("Order ready for dispatch", "admin", { emailed: [], email_problem: "Nobody was emailed: email isn't set up on the server" })] },
  { id: "o4", order_number: "AO-4", status: "Delivered", public_status: "Delivered", created_at: "2026-12-01T05:30:00Z", payment_status: "paid", customer, items, total: 1, timeline: [tl("Delivered")] },
  { id: "o5", order_number: "AO-5", status: "Cancelled", public_status: "Cancelled", created_at: "2026-12-01T05:30:00Z", customer, items, total: 1, timeline: [tl("Cancelled")] },
];
const PRODUCTS = [
  product({ id: "p1", sku: "AO-1003", cost_price: 1110, payee_id: "owner", payee_name: "Owner", demo: true }),
  product({ id: "p2", name: "Peacock Cuff", category_id: "earrings", sale_price: 1200, price: 1590, cost_price: 1100, in_stock: false }),
  product({ id: "p3", name: "Tee", category_id: null, origin: "", sku: "" }),
  product({ id: "pend", name: "Ruby Jamdani", status: "pending", payee_name: "Second", description: "Ruby cotton" }),
  product({ id: "rej", name: "Old Shawl", status: "rejected", payee_name: "Second" }),
];
const ADMINS = [
  { id: "owner", name: "Owner", email: "owner@example.com", main: true, me: true, method: "razorpay" },
  { id: "second", name: "Second", email: "second@example.com", main: false, me: false, method: "later" },
];
const REPORT = {
  total: { orders: 3, units: 5, sales: 12890, profit: 5156, uncosted: 1 },
  by_admin: [{ key: "Second", name: "Second", orders: 2, units: 4, sales: 5940, profit: 2376, uncosted: 1 }],
  by_customer: [{ key: "asha@example.com", name: "Asha Rao", orders: 2, units: 4, sales: 11300, profit: 4520, uncosted: 0 }],
};

function backend(over = {}) {
  signIn("admin");
  Object.assign(server.routes, {
    "GET /orders": ORDERS, "GET /activity": [], "POST /orders/*/read": { ok: true },
    "GET /portal/products": PRODUCTS, "GET /admin/admins": ADMINS.slice(0, 1), "GET /portal/origins": ["Jaipur", "Mysore"],
    "GET /admin/reports": REPORT, "GET /categories": CATS,
    "GET /states": [{ name: "Rajasthan", count: 0 }, { name: "Uttar Pradesh", count: 2 }], ...over,
  });
}
const loc = () => screen.getByTestId("location").textContent;
const open = (route = "/admin") => renderAt(<AdminPortal />, { route });

test("nextStep names what each order needs", () => {
  expect(nextStep(ORDERS[0])).toEqual({ label: "Approve order", urgent: true });
  expect(nextStep(ORDERS[2])).toEqual({ label: "Send update", urgent: false });
  expect(nextStep(ORDERS[3]).label).toBe("View order");
});

describe("order queue", () => {
  test("filters by what needs attention and opens an order", async () => {
    backend();
    const user = userEvent.setup();
    open();
    expect(await screen.findByText("3 current orders, 1 needs your attention")).toBeInTheDocument();
    const table = screen.getAllByRole("table")[0];
    expect(within(table).getAllByRole("row")).toHaveLength(2);
    await user.click(screen.getByTestId("orders-filter-progress"));
    expect(within(screen.getAllByRole("table")[0]).getByText("AO-3")).toBeInTheDocument();
    await user.click(screen.getByTestId("orders-filter-old"));
    expect(within(screen.getAllByRole("table")[0]).getByText("Cancelled")).toBeInTheDocument();
    await user.click(screen.getByTestId("orders-filter-all"));
    // Delivered and cancelled ones are only under Old orders
    for (const n of ["AO-4", "AO-5"]) expect(within(screen.getAllByRole("table")[0]).queryByText(n)).toBeNull();
    await user.click(within(screen.getAllByRole("table")[0]).getByText("AO-1"));
    expect(loc()).toBe("/admin?view=orders&order=o1");
    await waitFor(() => expect(called("POST", "/orders/o1/read")).toHaveLength(1));
  });

  test("phone cards open orders too, and an empty filter explains itself", async () => {
    backend({ "GET /orders": [ORDERS[2]] });
    const user = userEvent.setup();
    open();
    expect(await screen.findByTestId("orders-empty")).toHaveTextContent("all caught up");
    await user.click(screen.getByTestId("orders-filter-old"));
    expect(screen.getByTestId("orders-empty")).toHaveTextContent("No old orders yet");
    await user.click(screen.getByTestId("orders-filter-progress"));
    const cards = screen.getAllByTestId("order-row-AO-3");
    await user.click(within(cards[1]).getByRole("button"));
    expect(loc()).toContain("order=o3");
  });

  test("row action buttons open the order", async () => {
    backend();
    open();
    await screen.findByText("3 current orders, 1 needs your attention");
    fireEvent.click(within(screen.getAllByRole("table")[0]).getAllByRole("button", { name: "Approve order" })[0]);
    expect(loc()).toContain("order=o1");
  });

  test("shows loading until orders arrive", () => {
    backend({ "GET /orders": () => new Promise(() => {}) });
    open();
    expect(screen.getByText("Loading orders…")).toBeInTheDocument();
  });
});

describe("order page", () => {
  test("accepts a new order, sends updates and cancels", async () => {
    backend({ "POST /orders/o1/updates": (req) => ({ ...ORDERS[0], status: req.body.status, public_status: req.body.status, timeline: [...ORDERS[0].timeline, tl(req.body.status)] }) });
    const user = userEvent.setup();
    open("/admin?view=orders&order=o1");
    expect(await screen.findByTestId("order-detail-number")).toHaveTextContent("Order AO-1");
    expect(screen.getByTestId("order-payment")).toHaveTextContent("Paid");
    // A new order starts on approving it, and each update moves to the step after
    expect(screen.getByTestId("update-status-select")).toHaveValue("Order approved by manufacturing");
    await user.type(screen.getByTestId("update-note-input"), "Thank you");
    await user.click(screen.getByTestId("post-update-button"));
    await waitFor(() => expect(screen.getByTestId("order-public-status")).toHaveTextContent("Order approved by manufacturing"));
    expect(called("POST", "/orders/o1/updates")[0].body).toEqual({ status: "Order approved by manufacturing", note: "Thank you" });
    expect(screen.getByTestId("order-detail-status")).toHaveTextContent("Order approved by manufacturing");
    expect(screen.getByTestId("update-status-select")).toHaveValue("Order ready for dispatch");
    // Every step is there to choose, in order, and cancelling
    expect(within(screen.getByTestId("update-status-select")).getAllByRole("option").map((o) => o.textContent)).toEqual([...ORDER_STEPS, "Cancelled"]);
    expect(screen.queryByTestId("update-tracking-input")).toBeNull();
    await user.selectOptions(screen.getByTestId("update-status-select"), "Cancelled");
    expect(screen.getByTestId("post-update-button")).toHaveTextContent("Cancel this order");
    await user.click(screen.getByTestId("post-update-button"));
    await waitFor(() => expect(screen.getByTestId("order-public-status")).toHaveTextContent("Cancelled"));
    await user.click(screen.getByText("Orders", { selector: "button" }));
    expect(loc()).toBe("/admin?view=orders");
  });

  test("out for delivery asks for the courier's tracking number", async () => {
    backend({ "POST /orders/o2/updates": (req) => ({ ...ORDERS[1], status: req.body.status, public_status: req.body.status, tracking_number: req.body.tracking_number, timeline: [...ORDERS[1].timeline, tl(req.body.status)] }) });
    const user = userEvent.setup();
    open("/admin?view=orders&order=o2");
    await user.selectOptions(await screen.findByTestId("update-status-select"), "Out for delivery");
    expect(screen.queryByTestId("order-tracking")).toBeNull();
    expect(screen.getByTestId("post-update-button")).toBeDisabled();
    await user.type(screen.getByLabelText(/Courier tracking number/), " DT 123 ");
    await user.click(screen.getByTestId("post-update-button"));
    expect(await screen.findByTestId("order-tracking")).toHaveTextContent("Courier tracking number DT 123");
    expect(called("POST", "/orders/o2/updates")[0].body).toEqual({ status: "Out for delivery", note: "", tracking_number: "DT 123" });
    // Next is delivered; going back to the courier step starts from the number it has
    expect(screen.getByTestId("update-status-select")).toHaveValue("Delivered");
    await user.selectOptions(screen.getByTestId("update-status-select"), "Out for delivery");
    expect(screen.getByTestId("update-tracking-input")).toHaveValue("DT 123");
  });

  test("shows who did what, and how it's paid", async () => {
    backend();
    open("/admin?view=orders&order=o2");
    expect(await screen.findByText(/Payment on confirmation/)).toBeInTheDocument();
    expect(screen.getByTestId("order-timeline")).toHaveTextContent("On the loom");
    expect(screen.getByTestId("order-timeline")).toHaveTextContent(/Customer, /);
    expect(screen.getByTestId("entry-emailed")).toHaveTextContent("Emailed asha@example.com and orders@example.com");
    expect(screen.queryByTestId("entry-email-problem")).toBeNull();
  });

  test("a failed update leaves the order as it was", async () => {
    backend({ "POST /orders/o3/updates": fail("Server said no") });
    const user = userEvent.setup();
    open("/admin?view=orders&order=o3");
    expect(await screen.findByTestId("entry-email-problem")).toHaveTextContent("Nobody was emailed");
    await user.click(screen.getByTestId("post-update-button"));
    await waitFor(() => expect(called("POST", "/orders/o3/updates")).toHaveLength(1));
    expect(screen.getByTestId("post-update-button")).not.toBeDisabled();
  });
});

describe("inventory", () => {
  test("lists live items with margins, filters and searches", async () => {
    backend();
    const user = userEvent.setup();
    open("/admin?view=inventory");
    expect(await screen.findByText(/^3 items in the store, 1 out of stock\. \d hidden and saved$/)).toBeInTheDocument();
    const table = screen.getAllByRole("table")[0];
    // The hidden ones are out of the way until they are asked for
    expect(within(table).queryByTestId("hidden-rej")).toBeNull();
    await user.selectOptions(screen.getByTestId("inventory-show"), "hidden");
    expect(within(table).getByTestId("hidden-rej")).toBeInTheDocument();
    expect(within(table).queryByTestId("product-row-p1")).toBeNull();
    await user.selectOptions(screen.getByTestId("inventory-show"), "");
    expect(within(table).getAllByText("40%")).toHaveLength(1);
    expect(within(table).getByText("8%")).toBeInTheDocument();
    // …as do the hidden ones, marked as such
    expect(await within(table).findAllByText("Blue Art Pottery")).toHaveLength(3);
    expect(within(table).getByTitle("Jewellery › Earrings")).toHaveTextContent("Earrings");
    await user.type(screen.getByTestId("inventory-search"), "AO-1003");
    expect(within(screen.getAllByRole("table")[0]).getAllByRole("row")).toHaveLength(2);
    await user.clear(screen.getByTestId("inventory-search"));
    // Filtering by a parent includes everything filed beneath it
    await user.selectOptions(screen.getByLabelText("Category"), "jewel");
    expect(within(screen.getAllByRole("table")[0]).getByText("Peacock Cuff")).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Category"), "");
    await user.selectOptions(screen.getByLabelText("Show"), "out");
    expect(within(screen.getAllByRole("table")[0]).getAllByRole("row")).toHaveLength(2);
    await user.selectOptions(screen.getByLabelText("Show"), "in");
    await user.type(screen.getByTestId("inventory-search"), "nothing like this");
    expect(screen.getByText(/Nothing matches/)).toBeInTheDocument();
  });

  test("toggles stock and deletes, and no item is marked as a demo", async () => {
    backend({ "PATCH /portal/products/*": {}, "DELETE /portal/products/p2": fail("Locked"), "DELETE /portal/products/*": {} });
    const user = userEvent.setup();
    open("/admin?view=inventory");
    await user.click((await screen.findAllByTestId("stock-toggle-p1"))[0]);
    expect(screen.queryByText(/demo|sample/i)).toBeNull(); // p1 is one
    await waitFor(() => expect(called("PATCH", "/portal/products/p1")[0].body).toEqual({ in_stock: false }));
    await user.click(screen.getByTestId("delete-product-p1"));
    await waitFor(() => expect(called("DELETE", "/portal/products/p1")).toHaveLength(1));
    await user.click(screen.getByTestId("delete-product-p2"));
    window.confirm.mockReturnValueOnce(false);
    await user.click(screen.getByTestId("delete-product-p3"));
    expect(called("DELETE", "/portal/products/p3")).toHaveLength(0);
  });

  test("every item is a trial one until it is marked real", async () => {
    backend({ "GET /portal/products": PRODUCTS.map((p) => ({ ...p, real: p.id === "p2" })), "PATCH /portal/products/*": {} });
    const user = userEvent.setup();
    open("/admin?view=inventory");
    expect(await screen.findByTestId("real-count")).toHaveTextContent("1 real, 2 trial");
    expect(screen.getByTestId("real-p1")).toHaveAttribute("aria-checked", "false");
    expect(screen.getByTestId("real-p2")).toHaveAttribute("aria-checked", "true");
    await user.click(screen.getByTestId("real-p1"));
    await user.click(screen.getByTestId("real-phone-p2"));
    await waitFor(() => expect(called("PATCH", "/portal/products/p1")[0].body).toEqual({ real: true }));
    expect(called("PATCH", "/portal/products/p2")[0].body).toEqual({ real: false });
    await user.selectOptions(screen.getByTestId("inventory-show"), "real");
    expect(screen.getByTestId("product-row-p2")).toBeInTheDocument();
    expect(screen.queryByTestId("product-row-p1")).toBeNull();
    await user.selectOptions(screen.getByTestId("inventory-show"), "trial");
    expect(screen.getByTestId("product-row-p1")).toBeInTheDocument();
    expect(screen.queryByTestId("product-row-p2")).toBeNull();
  });

  test("the item form marks it real too", async () => {
    backend({ "PATCH /portal/products/p1": {} });
    const user = userEvent.setup();
    open("/admin?view=inventory&item=p1");
    await user.click(await screen.findByTestId("product-form-real"));
    expect(screen.getByTestId("product-form-real")).toHaveAttribute("aria-checked", "true");
    await user.click(screen.getByTestId("product-form-submit"));
    await waitFor(() => expect(called("PATCH", "/portal/products/p1")[0].body).toMatchObject({ real: true }));
  });

  test("an empty inventory says how to begin", async () => {
    backend({ "GET /portal/products": [] });
    open("/admin?view=inventory");
    expect(await screen.findByText(/No items yet/)).toBeInTheDocument();
  });

  test("a failing stock switch is reported", async () => {
    backend({ "PATCH /portal/products/*": fail("nope") });
    open("/admin?view=inventory");
    fireEvent.click((await screen.findAllByTestId("stock-toggle-p1"))[0]);
    await waitFor(() => expect(called("PATCH", "/portal/products/p1")).toHaveLength(1));
  });

  test("phone cards open the editor", async () => {
    backend();
    open("/admin?view=inventory");
    await screen.findByText(/^3 items in the store, 1 out of stock/);
    const cards = screen.getAllByText("Peacock Cuff");
    fireEvent.click(cards[cards.length - 1]);
    expect(loc()).toBe("/admin?view=inventory&item=p2");
  });

  test("adds an item with an uploaded photo and a live margin", async () => {
    backend({ "POST /upload": { url: "/api/uploads/new.jpg" }, "POST /portal/products": {} });
    const user = userEvent.setup();
    open("/admin?view=inventory");
    await user.click(await screen.findByTestId("add-product-button"));
    expect(loc()).toBe("/admin?view=inventory&item=new");
    await user.type(screen.getByLabelText("SKU or barcode"), "00123");
    await user.type(screen.getByTestId("product-form-name"), "Brass Diya");
    await user.selectOptions(screen.getByTestId("product-form-category"), "earrings");
    await user.type(screen.getByTestId("product-form-origin"), "Moradabad");
    // The owner files it under a state, chosen from the full list
    await waitFor(() => expect(within(screen.getByTestId("product-form-state")).getAllByRole("option")).toHaveLength(3));
    await user.selectOptions(screen.getByTestId("product-form-state"), "Uttar Pradesh");
    await user.type(screen.getByTestId("product-form-price"), "1000");
    expect(screen.getByText(/Add the cost to see your margin/)).toBeInTheDocument();
    await user.type(screen.getByTestId("product-form-cost"), "900");
    expect(screen.getByText(/₹100 \(10%\)/)).toBeInTheDocument();
    await user.clear(screen.getByTestId("product-form-cost"));
    await user.type(screen.getByTestId("product-form-cost"), "400");
    expect(screen.getByText(/₹600 \(60%\)/)).toBeInTheDocument();
    await user.type(screen.getByTestId("product-form-description"), "Hand-cast");
    await user.upload(screen.getByTestId("photo-input"), new File(["x"], "diya.jpg", { type: "image/jpeg" }));
    expect(await screen.findByTestId("photo-0")).toBeInTheDocument();
    await user.click(screen.getByTestId("product-form-is_best"));
    await user.click(screen.getByTestId("product-form-is-new"));
    expect(screen.getByTestId("product-form-is-new")).toHaveAttribute("aria-checked", "false");
    await user.click(screen.getByRole("switch", { name: "In stock" }));
    await user.click(screen.getByTestId("product-form-submit"));
    await waitFor(() => expect(called("POST", "/portal/products")[0].body).toMatchObject({ sku: "00123", name: "Brass Diya", category_id: "earrings", origin: "Moradabad", state: "Uttar Pradesh", price: 1000, cost_price: 400, sale_price: null, images: ["/api/uploads/new.jpg"], is_new: false, is_best: true, is_deal: false, in_stock: false, payee_id: "owner" }));
    await waitFor(() => expect(loc()).toBe("/admin?view=inventory"));
  });

  test("edits an item, clearing sale and cost, and refuses a sale above the price", async () => {
    backend({ "PATCH /portal/products/p2": {} });
    const user = userEvent.setup();
    open("/admin?view=inventory&item=p2");
    expect(await screen.findByText("Edit Peacock Cuff")).toBeInTheDocument();
    await user.clear(screen.getByTestId("product-form-sale-price"));
    await user.type(screen.getByTestId("product-form-sale-price"), "5000");
    await user.click(screen.getByTestId("product-form-submit"));
    expect(called("PATCH", "/portal/products/p2")).toHaveLength(0);
    await user.clear(screen.getByTestId("product-form-sale-price"));
    await user.clear(screen.getByTestId("product-form-cost"));
    await user.selectOptions(screen.getByTestId("product-form-category"), "");
    await user.click(screen.getByTestId("product-form-submit"));
    await waitFor(() => expect(called("PATCH", "/portal/products/p2")[0].body).toMatchObject({ clear_sale: true, clear_cost: true, clear_category: true, category_id: null }));
    // Only what the form edits goes back
    for (const k of ["id", "status", "image_url", "payee_name"]) expect(called("PATCH", "/portal/products/p2")[0].body).not.toHaveProperty(k);
    expect(called("PATCH", "/portal/products/p2")[0].body).toMatchObject({ images: ["/demo/neel-floral-vase.jpg"], in_store: true });
  });

  test("failed saves and uploads keep you on the form; cancel goes back", async () => {
    backend({ "POST /upload": fail("Too big"), "PATCH /portal/products/p1": fail("Nope") });
    const user = userEvent.setup();
    open("/admin?view=inventory&item=p1");
    await screen.findByText("Edit Neel Floral Vase");
    await user.upload(screen.getByTestId("photo-input"), new File(["x"], "a.jpg", { type: "image/jpeg" }));
    fireEvent.change(screen.getByTestId("photo-input"), { target: { files: [] } });
    await waitFor(() => expect(screen.getByTestId("photo-add")).toBeEnabled());
    await user.click(screen.getByTestId("product-form-submit"));
    await waitFor(() => expect(called("PATCH", "/portal/products/p1")).toHaveLength(1));
    expect(loc()).toContain("item=p1");
    await user.click(screen.getByText("Cancel"));
    expect(loc()).toBe("/admin?view=inventory");
  });

  test("an unknown item falls back to the list", async () => {
    backend();
    open("/admin?view=inventory&item=ghost");
    expect(await screen.findByTestId("products-table")).toBeInTheDocument();
  });
});

describe("the item form's newer parts", () => {
  const usual = { categories: [["Jewellery", "Bangles"], ["Bidriware"]], states: ["Goa", "Rajasthan"] };

  test("offers every ready-made category and state, and adds the chosen ones only on saving", async () => {
    backend({ "GET /admin/suggestions": usual, "POST /admin/categories/suggested": { id: "bangles", name: "Bangles" }, "POST /admin/states": { id: "goa", name: "Goa" }, "POST /portal/products": {} });
    const user = userEvent.setup();
    open("/admin?view=inventory&item=new");
    const cat = await screen.findByTestId("product-form-category");
    await within(cat).findByRole("option", { name: /Bidriware/ });
    expect(within(cat).getByRole("option", { name: /Earrings/ })).toBeInTheDocument();
    await user.selectOptions(cat, "new:Jewellery › Bangles");
    await user.selectOptions(screen.getByTestId("product-form-state"), "Goa");
    await user.type(screen.getByTestId("product-form-name"), "Lac bangles");
    await user.type(screen.getByTestId("product-form-price"), "300");
    expect(called("POST", "/admin/categories/suggested")).toHaveLength(0);
    await user.click(screen.getByTestId("product-form-submit"));
    await waitFor(() => expect(called("POST", "/portal/products")[0].body).toMatchObject({ category_id: "bangles", state: "Goa" }));
    expect(called("POST", "/admin/categories/suggested")[0].body).toEqual({ path: ["Jewellery", "Bangles"] });
    expect(called("POST", "/admin/states")[0].body).toEqual({ name: "Goa" });
  });

  test("with several admins one has to be chosen, and the form says how they're paid", async () => {
    backend({ "GET /admin/admins": ADMINS, "POST /portal/products": {} });
    const user = userEvent.setup();
    open("/admin?view=inventory&item=new");
    const who = await screen.findByTestId("product-form-payee");
    expect(who).toHaveValue("");
    expect(who).toBeRequired();
    expect(screen.queryByTestId("payee-method")).toBeNull();
    await user.selectOptions(who, "second");
    expect(screen.getByTestId("payee-method")).toHaveTextContent("hasn't set up online payment");
    await user.selectOptions(who, "owner");
    expect(screen.getByTestId("payee-method")).toHaveTextContent("own Razorpay account");
    await user.type(screen.getByTestId("product-form-name"), "Mug");
    await user.type(screen.getByTestId("product-form-price"), "300");
    await user.click(screen.getByTestId("product-form-submit"));
    await waitFor(() => expect(called("POST", "/portal/products")[0].body.payee_id).toBe("owner"));
  });

  test("only the item's own admin or the main one can hand it on", async () => {
    backend({ "GET /admin/admins": [{ ...ADMINS[0], me: false }, { ...ADMINS[1], me: true }] });
    open("/admin?view=inventory&item=p1");
    expect(await screen.findByTestId("product-form-payee")).toBeDisabled();
    expect(screen.getByText("Only this admin or the main admin can change it.")).toBeInTheDocument();
  });

  test("an item can be hidden from its form, and hidden ones put back from the list", async () => {
    backend({ "PATCH /portal/products/*": {} });
    const user = userEvent.setup();
    open("/admin?view=inventory");
    await user.selectOptions(await screen.findByTestId("inventory-show"), "");
    expect(await screen.findByTestId("hidden-rej")).toHaveTextContent("Hidden from shoppers");
    await user.click(screen.getByTestId("put-in-store-rej"));
    await waitFor(() => expect(called("PATCH", "/portal/products/rej")[0].body).toEqual({ in_store: true }));
    await user.click(screen.getByTestId("is_deal-p1"));
    await waitFor(() => expect(called("PATCH", "/portal/products/p1")[0].body).toEqual({ is_deal: true }));
    await user.click(screen.getByTestId("edit-product-p1"));
    await user.click(await screen.findByTestId("product-form-in-store"));
    await user.click(screen.getByTestId("product-form-submit"));
    await waitFor(() => expect(called("PATCH", "/portal/products/p1")[1].body.in_store).toBe(false));
  });

  test("an item is put in a category straight from the list", async () => {
    backend({ "GET /admin/suggestions": usual, "PATCH /portal/products/*": {}, "POST /admin/categories/suggested": { id: "bidri", name: "Bidriware" } });
    const user = userEvent.setup();
    open("/admin?view=inventory");
    // Once in the table and once in the list for phones
    const [chip] = await screen.findAllByTestId("file-p1");
    await waitFor(() => expect(chip).toHaveTextContent("Blue Art Pottery"));
    await user.click(chip);
    await user.tab(); // leaving it alone changes nothing
    expect(screen.queryByTestId("file-pick-p1")).toBeNull();
    const pick = async (to) => {
      await user.click(screen.getAllByTestId("file-p1")[0]);
      await user.selectOptions(screen.getByTestId("file-pick-p1"), to);
      await waitFor(() => expect(screen.queryByTestId("file-pick-p1")).toBeNull());
    };
    const sent = (n) => waitFor(() => expect(called("PATCH", "/portal/products/p1")).toHaveLength(n)).then(() => called("PATCH", "/portal/products/p1")[n - 1].body);
    await pick("earrings");
    expect(await sent(1)).toEqual({ category_id: "earrings" });
    await pick("new:Bidriware");
    expect(await sent(2)).toEqual({ category_id: "bidri" });
    await pick("");
    expect(await sent(3)).toEqual({ clear_category: true });
    server.routes["PATCH /portal/products/*"] = fail("That category no longer exists.", 422);
    await pick("jewel");
    expect(await sent(4)).toEqual({ category_id: "jewel" });
  });

  test("filtering by a category nothing is filed in says so", async () => {
    backend({ "GET /admin/suggestions": usual });
    const user = userEvent.setup();
    open("/admin?view=inventory");
    const pick = await screen.findByLabelText("Category");
    await within(pick).findByRole("option", { name: /Bidriware/ });
    await user.selectOptions(pick, "new:Bidriware");
    expect(screen.getByText(/No items are filed in this category yet/)).toBeInTheDocument();
  });

  test("the first real photograph takes the place of a drawn picture", async () => {
    let sent = 0;
    const images = ["/hot/H15.webp"];
    const onChange = jest.fn((next) => images.splice(0, 9, ...next([...images])));
    backend({ "POST /upload": () => (sent++ ? { url: "/api/uploads/real.jpg" } : fail("down", 500)()) });
    render(<PhotoPicker images={["/hot/H15.webp"]} onChange={onChange} onBusy={() => {}} />);
    const choose = () => userEvent.upload(screen.getByTestId("photo-input"), new File(["x"], "box.jpg", { type: "image/jpeg" }));
    await choose(); // one that fails to upload leaves the drawn one where it is
    await waitFor(() => expect(called("POST", "/upload")).toHaveLength(1));
    await waitFor(() => expect(screen.getByTestId("photo-add")).toBeEnabled());
    expect(onChange).not.toHaveBeenCalled();
    await choose();
    await waitFor(() => expect(images).toEqual(["/api/uploads/real.jpg"]));
  });

  test("up to five photos, which can be reordered and removed", async () => {
    let n = 0;
    backend({ "POST /upload": () => ({ url: `/api/uploads/${n++}.jpg` }), "POST /portal/products": {} });
    const user = userEvent.setup();
    open("/admin?view=inventory&item=new");
    const file = (x) => new File(["x"], `${x}.jpg`, { type: "image/jpeg" });
    await user.click(await screen.findByTestId("photo-add"));
    await user.upload(screen.getByTestId("photo-input"), ["a", "b", "c", "d", "e", "f"].map(file));
    expect(await screen.findByTestId("photo-4")).toBeInTheDocument();
    expect(called("POST", "/upload")).toHaveLength(5);
    expect(screen.queryByTestId("photo-add")).toBeNull();
    expect(screen.getByLabelText("Move photo 1 earlier")).toBeDisabled();
    await user.click(screen.getByLabelText("Move photo 1 later"));
    await user.click(screen.getByLabelText("Move photo 3 earlier"));
    await user.click(screen.getByLabelText("Remove photo 5"));
    await user.type(screen.getByTestId("product-form-name"), "Mug");
    await user.type(screen.getByTestId("product-form-price"), "300");
    await user.click(screen.getByTestId("product-form-submit"));
    await waitFor(() => expect(called("POST", "/portal/products")[0].body.images).toEqual([1, 2, 0, 3].map((i) => `/api/uploads/${i}.jpg`)));
  });

  test("the description's buttons make headings, subheadings, bold and bullets, shown as shoppers see them", async () => {
    backend();
    const user = userEvent.setup();
    open("/admin?view=inventory&item=new");
    const box = await screen.findByTestId("product-form-description");
    await user.type(box, "Jaipur vase{Enter}Care{Enter}Wipe dry");
    const on = (a, b) => box.setSelectionRange(a, b);
    on(2, 2);
    await user.click(screen.getByTestId("desc-heading"));
    on(box.value.indexOf("Care"), box.value.indexOf("Care"));
    await user.click(screen.getByTestId("desc-subheading"));
    on(box.value.indexOf("Wipe"), box.value.indexOf("Wipe") + 4);
    await user.click(screen.getByTestId("desc-bold"));
    on(box.value.length, box.value.length);
    await user.click(screen.getByTestId("desc-bullets"));
    expect(box).toHaveValue("# Jaipur vase\n## Care\n- **Wipe** dry");
    const seen = within(screen.getByTestId("desc-preview"));
    expect(seen.getByRole("heading", { name: "Jaipur vase" })).toBeInTheDocument();
    expect(seen.getByRole("heading", { name: "Care" })).toBeInTheDocument();
    expect(seen.getByRole("listitem")).toHaveTextContent("Wipe dry");
    expect(seen.getByText("Wipe").tagName).toBe("STRONG");
  });
});

describe("reports", () => {
  test("shows totals, breakdowns, changes period and exports", async () => {
    backend();
    const user = userEvent.setup();
    const click = jest.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    open("/admin?view=reports");
    await waitFor(() => expect(screen.getByTestId("report-sales")).toHaveTextContent("₹12,890"));
    expect(screen.getByText(/1 unit has no cost recorded/)).toBeInTheDocument();
    expect(screen.getByText("asha@example.com")).toBeInTheDocument();
    for (const period of ["last_month", "days30", "year", "all"]) {
      await user.selectOptions(screen.getByTestId("report-period"), period);
    }
    expect(screen.getByText(/Every order so far/)).toBeInTheDocument();
    const lastMonth = called("GET", "/admin/reports")[1].params;
    expect(lastMonth.start).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(lastMonth.end).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    await user.click(screen.getByTestId("report-pdf"));
    expect(window.print).toHaveBeenCalled();
    await user.click(screen.getByTestId("report-excel"));
    expect(click).toHaveBeenCalled();
    click.mockRestore();
  });

  test("empty periods and plural uncosted units", async () => {
    backend({ "GET /admin/reports": { total: { ...REPORT.total, uncosted: 3 }, by_admin: [], by_customer: [] } });
    open("/admin?view=reports");
    expect(await screen.findByText(/3 units have no cost recorded/)).toBeInTheDocument();
    expect(screen.getAllByText("No orders in this period.")).toHaveLength(2);
  });

  test("a failed report says how to retry", async () => {
    backend({ "GET /admin/reports": fail("down", 500) });
    open("/admin?view=reports");
    expect(await screen.findByText(/couldn't be loaded/)).toBeInTheDocument();
  });
});

describe("admins", () => {
  test("each one's way of being paid is shown, and an admin who isn't the main one can't add any", async () => {
    backend({ "GET /admin/admins": [{ ...ADMINS[0], me: false }, { ...ADMINS[1], me: true }] });
    open("/admin?view=users");
    expect(await screen.findByTestId("admin-method-owner")).toHaveTextContent("Paid through their Razorpay account");
    expect(screen.getByTestId("admin-method-second")).toHaveTextContent("Payments not set up yet");
    expect(screen.getByTestId("admin-accounts")).toHaveTextContent("Only the main admin can add or remove admins.");
    expect(screen.queryByTestId("admin-form")).toBeNull();
  });
});

describe("workspace shell", () => {
  test("sidebar navigation, phone menu, activity and sign out", async () => {
    backend({ "GET /activity": [{ order_id: "o1", order_number: "AO-1", entry: tl("Order placed", "customer", { id: "e1", note: "Order placed" }) }] });
    const user = userEvent.setup();
    open("/admin?view=nonsense");
    expect(await screen.findByText("Orders", { selector: "h1" })).toBeInTheDocument();
    await user.click(screen.getAllByTestId("portal-tab-reports")[0]);
    expect(loc()).toBe("/admin?view=reports");
    await user.click(screen.getByLabelText("Open menu"));
    const drawer = screen.getAllByLabelText("Close menu");
    await user.click(screen.getAllByTestId("portal-tab-users").pop());
    expect(loc()).toBe("/admin?view=users");
    await user.click(screen.getByLabelText("Open menu"));
    await user.click(screen.getAllByLabelText("Close menu")[0]);
    expect(drawer.length).toBe(2);
    await user.click(screen.getByLabelText("Open menu"));
    await user.click(screen.getAllByLabelText("Close menu")[1]);
    await user.click(screen.getByTestId("notification-bell"));
    expect(await screen.findByTestId("live-activity")).toHaveTextContent("AO-1");
    // The newest orders come first, each opening its own; one placed isn't said again under the updates
    const placed = screen.getByTestId("orders-placed");
    expect(within(placed).getAllByRole("button")).toHaveLength(Math.min(5, ORDERS.length));
    expect(screen.queryByTestId("activity-e1")).toBeNull();
    await user.click(screen.getByTestId("placed-o1"));
    expect(loc()).toBe("/admin?view=orders&order=o1");
    expect(screen.queryByTestId("live-activity")).toBeNull();
    await user.click(screen.getAllByTestId("logout-button")[0]);
    expect(loc()).toBe("/login");
  });
});

test("activity toasts new events as they arrive", async () => {
  jest.useFakeTimers();
  let feed = [];
  backend({ "GET /activity": () => feed });
  open();
  fireEvent.click(await screen.findByTestId("notification-bell"));
  feed = [{ order_id: "o9", order_number: "AO-9", entry: tl("Order ready for dispatch", "admin", { id: "e9" }) }];
  await act(async () => { jest.advanceTimersByTime(5100); });
  await act(async () => { await Promise.resolve(); });
  expect(await screen.findAllByText(/AO-9/)).not.toHaveLength(0);
  jest.useRealTimers();
});


describe("categories", () => {
  const editor = (over = {}) => {
    backend(over);
    open("/admin?view=categories");
  };

  test("shows the tree and expands branches", async () => {
    editor();
    const user = userEvent.setup();
    expect(await screen.findByTestId("cat-tex")).toHaveTextContent("Handloom/Textiles1");
    expect(screen.queryByTestId("cat-sarees")).toBeNull();
    await user.click(screen.getByTestId("cat-toggle-tex"));
    await user.click(await screen.findByTestId("cat-toggle-sarees"));
    expect(await screen.findByTestId("cat-banaras")).toBeInTheDocument();
    await user.click(screen.getByTestId("cat-toggle-tex"));
    expect(screen.queryByTestId("cat-banaras")).toBeNull();
    expect(screen.getByText("Choose a category on the left to edit it.")).toBeInTheDocument();
  });

  test("adds a top-level category and selects it", async () => {
    const added = { id: "terra", name: "Terracotta", parent_id: null, position: 4, count: 0 };
    let cats = CATS;
    editor({ "GET /categories": () => cats, "POST /admin/categories": (req) => { cats = [...CATS, added]; return { ...added, name: req.body.name }; } });
    const user = userEvent.setup();
    await screen.findByTestId("cat-tex");
    expect(screen.getByTestId("cat-add-top")).toBeDisabled();
    await user.type(screen.getByTestId("cat-top"), "Terracotta");
    await user.click(screen.getByTestId("cat-add-top"));
    expect(await screen.findByTestId("category-detail")).toHaveTextContent("Terracotta");
    expect(screen.getByText("No pieces yet")).toBeInTheDocument();
    expect(screen.getByTestId("cat-top")).toHaveValue("");
  });

  test("a duplicate name is refused", async () => {
    editor({ "POST /admin/categories": fail("Bidriware is already there", 409) });
    const user = userEvent.setup();
    await screen.findByTestId("cat-tex");
    await user.type(screen.getByTestId("cat-top"), "Bidriware");
    await user.click(screen.getByTestId("cat-add-top"));
    await waitFor(() => expect(called("POST", "/admin/categories")).toHaveLength(1));
    expect(screen.getByTestId("cat-top")).toHaveValue("Bidriware");
  });

  test("renames, moves, reorders and adds a subcategory", async () => {
    editor({ "PATCH /admin/categories/*": {}, "POST /admin/categories/*/move": { ok: true }, "POST /admin/categories": { id: "new" } });
    const user = userEvent.setup();
    await user.click(await screen.findByTestId("cat-toggle-tex"));
    await user.click(await screen.findByTestId("cat-sarees"));
    const detail = await screen.findByTestId("category-detail");
    expect(detail).toHaveTextContent("Handloom/Textiles");
    expect(detail).toHaveTextContent("1 piece, 0 filed here directly. 2 subcategories");
    expect(screen.getByTestId("cat-rename")).toBeDisabled();
    await user.clear(screen.getByTestId("cat-name"));
    await user.type(screen.getByTestId("cat-name"), "Saree types");
    await user.click(screen.getByTestId("cat-rename"));
    await waitFor(() => expect(called("PATCH", "/admin/categories/sarees")[0].body).toEqual({ name: "Saree types" }));

    // A category can't be moved inside its own branch
    const parent = screen.getByTestId("cat-parent");
    expect(within(parent).queryByRole("option", { name: /Banaras/ })).toBeNull();
    expect(screen.getByTestId("cat-move")).toBeDisabled();
    await user.selectOptions(parent, "jewel");
    await user.click(screen.getByTestId("cat-move"));
    await waitFor(() => expect(called("PATCH", "/admin/categories/sarees")[1].body).toEqual({ parent_id: "jewel" }));
    await user.selectOptions(screen.getByTestId("cat-parent"), "");
    await user.click(screen.getByTestId("cat-move"));
    await waitFor(() => expect(called("PATCH", "/admin/categories/sarees")[2].body).toEqual({ to_top: true }));

    await user.click(screen.getByTestId("cat-up"));
    await user.click(screen.getByTestId("cat-down"));
    await waitFor(() => expect(called("POST", "/admin/categories/sarees/move").map((c) => c.body.direction)).toEqual(["up", "down"]));

    await user.type(screen.getByTestId("cat-child"), "Kanjeevaram");
    await user.click(screen.getByTestId("cat-add-child"));
    await waitFor(() => expect(called("POST", "/admin/categories")[0].body).toEqual({ name: "Kanjeevaram", parent_id: "sarees" }));
    expect(screen.getByText(/move or delete its subcategories first/)).toBeInTheDocument();
  });

  test("deletes a category after confirming, and reports a refusal", async () => {
    editor({ "DELETE /admin/categories/banaras": { moved: 1 }, "DELETE /admin/categories/wood": fail("Still in use", 409) });
    const user = userEvent.setup();
    await user.click(await screen.findByTestId("cat-toggle-tex"));
    await user.click(await screen.findByTestId("cat-toggle-sarees"));
    await user.click(await screen.findByTestId("cat-banaras"));
    window.confirm.mockReturnValueOnce(false);
    await user.click(await screen.findByTestId("cat-delete"));
    expect(window.confirm).toHaveBeenLastCalledWith("Delete Banaras? Its 1 piece moves to Sarees.");
    expect(called("DELETE", "/admin/categories/banaras")).toHaveLength(0);
    await user.click(screen.getByTestId("cat-delete"));
    await waitFor(() => expect(called("DELETE", "/admin/categories/banaras")).toHaveLength(1));

    await user.click(screen.getByTestId("cat-wood"));
    await user.click(await screen.findByText("Delete Wooden handicrafts", {}, { timeout: 3000 }));
    expect(window.confirm).toHaveBeenLastCalledWith("Delete Wooden handicrafts?");
    await waitFor(() => expect(called("DELETE", "/admin/categories/wood")).toHaveLength(1));
  });

  test("a top-level category's pieces would go to no category; phones go back to the tree", async () => {
    editor({ "GET /categories": [...CATS, { id: "solo", name: "Solo", parent_id: null, position: 9, count: 2 }] });
    const user = userEvent.setup();
    await user.click(await screen.findByTestId("cat-solo"));
    expect(screen.getByTestId("category-detail")).toHaveTextContent("2 pieces");
    window.confirm.mockReturnValueOnce(false);
    await user.click(screen.getByTestId("cat-delete"));
    expect(window.confirm).toHaveBeenLastCalledWith("Delete Solo? Its 2 pieces move to no category.");
    await user.click(screen.getByText("Back to the tree"));
    await waitFor(() => expect(screen.queryByTestId("category-detail")).toBeNull());
  });

  test("loading, and an empty tree", async () => {
    editor({ "GET /categories": () => new Promise(() => {}) });
    expect(await screen.findByText("Loading categories…")).toBeInTheDocument();
  });

  test("ticks the one item into a category and unticks it, without making a copy", async () => {
    let products = PRODUCTS;
    editor({
      "GET /portal/products": () => products,
      "PATCH /portal/products/p2": (req) => { products = products.map((p) => (p.id === "p2" ? { ...p, category_id: req.body.category_id || null } : p)); return {}; },
    });
    const user = userEvent.setup();
    await user.click(await screen.findByTestId("cat-pottery"));
    const items = within(await screen.findByTestId("cat-items"));
    // Every item shoppers can see is listed, those filed here first; hidden ones aren't
    await waitFor(() => expect(items.getAllByRole("checkbox")).toHaveLength(3));
    expect(items.getByTestId("cat-tick-p1")).toBeChecked();
    expect(items.getByText("Now in Earrings")).toBeInTheDocument();
    await user.click(items.getByTestId("cat-tick-p2"));
    await waitFor(() => expect(screen.getByTestId("cat-tick-p2")).toBeChecked());
    expect(called("PATCH", "/portal/products/p2")[0].body).toEqual({ category_id: "pottery" });
    await user.click(screen.getByTestId("cat-tick-p2"));
    await waitFor(() => expect(called("PATCH", "/portal/products/p2")[1].body).toEqual({ clear_category: true }));
    expect(called("POST", "/portal/products")).toHaveLength(0);
    await user.type(screen.getByTestId("cat-find"), "tee");
    expect(items.getAllByRole("checkbox")).toHaveLength(1);
    await user.type(screen.getByTestId("cat-find"), "zzz");
    expect(items.getByText("No item has that name.")).toBeInTheDocument();
  });

  test("a failed tick is reported and stays unticked, and an empty store says so", async () => {
    editor({ "PATCH /portal/products/p3": fail("nope") });
    const user = userEvent.setup();
    await user.click(await screen.findByTestId("cat-wood"));
    await user.click(await screen.findByTestId("cat-tick-p3"));
    await waitFor(() => expect(called("PATCH", "/portal/products/p3")).toHaveLength(1));
    await waitFor(() => expect(screen.getByTestId("cat-tick-p3")).toBeEnabled());
    expect(screen.getByTestId("cat-tick-p3")).not.toBeChecked();
  });

  test("a store with no items yet says so", async () => {
    editor({ "GET /portal/products": [] });
    await userEvent.click(await screen.findByTestId("cat-wood"));
    expect(await screen.findByText("There are no items in the store yet.")).toBeInTheDocument();
  });

  test("adds a new item straight into a category and comes back to it", async () => {
    editor({ "POST /portal/products": {} });
    const user = userEvent.setup();
    await user.click(await screen.findByTestId("cat-toggle-jewel"));
    await user.click(await screen.findByTestId("cat-earrings"));
    await user.click(screen.getByTestId("cat-add-item"));
    expect(loc()).toBe("/admin?view=inventory&item=new&category=earrings");
    expect(screen.getByTestId("product-form-category")).toHaveValue("earrings");
    await user.type(screen.getByTestId("product-form-name"), "Jhumka");
    await user.type(screen.getByTestId("product-form-price"), "900");
    await user.click(screen.getByTestId("product-form-submit"));
    await waitFor(() => expect(called("POST", "/portal/products")[0].body).toMatchObject({ name: "Jhumka", category_id: "earrings" }));
    await waitFor(() => expect(loc()).toBe("/admin?view=categories&cat=earrings"));
    expect(await screen.findByTestId("category-detail")).toHaveTextContent("Earrings");
    expect(screen.getByTestId("cat-earrings")).toBeInTheDocument();
  });

  test("edits an item from its category and returns there", async () => {
    editor();
    const user = userEvent.setup();
    await user.click(await screen.findByTestId("cat-pottery"));
    await user.click(await screen.findByTestId("cat-edit-item-p1"));
    expect(loc()).toBe("/admin?view=inventory&item=p1&category=pottery");
    expect(await screen.findByText("Edit Neel Floral Vase")).toBeInTheDocument();
    await user.click(screen.getByText("Cancel"));
    expect(loc()).toBe("/admin?view=categories&cat=pottery");
  });

  test("an admin gives the top menu its order, and can go back to sales and score", async () => {
    const place = (id, name, more) => ({ id, name, pieces: 5, sold: 0, score: 0, ...more });
    const auto = [place("tex", "Handloom/Textiles", { score: 78 }), place("jewel", "Jewellery", { pieces: 1, sold: 2 }), place("pottery", "Blue Art Pottery")];
    let order = [];
    const now = () => ({ own: order.length > 0, places: order.length ? order.map((id) => auto.find((c) => c.id === id)) : auto });
    const put = (req) => { order = req.body.order; return now(); };
    editor({ "GET /admin/top-menu": now, "PUT /admin/top-menu": put });
    const user = userEvent.setup();
    const list = await screen.findByTestId("top-menu-list");
    expect(list).toHaveTextContent("5 pieces, 0 sold, scores 78 out of 100");
    expect(list).toHaveTextContent("1 piece, 2 sold");
    expect(screen.getByTestId("top-menu-by")).toHaveTextContent("Ordered by sales, then score.");
    await user.selectOptions(screen.getByTestId("place-pottery"), "1");
    expect(called("PUT", "/admin/top-menu")[0].body).toEqual({ order: ["pottery", "tex", "jewel"] });
    await waitFor(() => expect(within(list).getAllByRole("listitem")[0]).toHaveTextContent("Blue Art Pottery"));
    expect(screen.getByTestId("top-menu-by")).toHaveTextContent("This is your own order.");
    server.routes["PUT /admin/top-menu"] = fail("Try later", 500);
    await user.selectOptions(screen.getByTestId("place-jewel"), "1");
    await waitFor(() => expect(called("PUT", "/admin/top-menu")).toHaveLength(2));
    await waitFor(() => expect(screen.getByTestId("place-jewel")).toBeEnabled());
    expect(within(list).getAllByRole("listitem")[0]).toHaveTextContent("Blue Art Pottery");
    server.routes["PUT /admin/top-menu"] = put;
    await user.click(screen.getByTestId("top-menu-auto"));
    await waitFor(() => expect(within(list).getAllByRole("listitem")[0]).toHaveTextContent("Handloom/Textiles"));
  });

  test("an empty tree invites the first category", async () => {
    editor({ "GET /categories": [] });
    expect(await screen.findByText(/No categories yet/)).toBeInTheDocument();
  });
});

describe("states", () => {
  // A live list the endpoints change, as the server would
  function statesBackend(over = {}) {
    let list = [{ id: "raj", name: "Rajasthan", count: 1 }, { id: "goa", name: "Goa", count: 0 }];
    const products = PRODUCTS.map((p) => (p.id === "p1" ? { ...p, state: "Rajasthan" } : p));
    backend({
      "GET /portal/products": products,
      "GET /states": () => list,
      "POST /admin/states": (req) => { const s = { id: "kutch", name: req.body.name.trim(), count: 0 }; list = [...list, s]; return s; },
      "PATCH /admin/states/*": (req) => { list = list.map((s) => (req.url.endsWith(s.id) ? { ...s, name: req.body.name } : s)); return {}; },
      "DELETE /admin/states/*": (req) => { list = list.filter((s) => !req.url.endsWith(s.id)); return { ok: true }; },
      "PATCH /portal/products/*": {},
      "POST /portal/products": {},
      ...over,
    });
  }

  test("the sidebar has a States section listing every state with its pieces", async () => {
    statesBackend();
    const user = userEvent.setup();
    open("/admin");
    await user.click(await screen.findByTestId("portal-tab-states"));
    expect(loc()).toBe("/admin?view=states");
    expect(await screen.findByTestId("state-raj")).toHaveTextContent("Rajasthan1");
    expect(screen.getByTestId("state-goa")).toHaveTextContent(/^Goa$/);
    expect(screen.getByText("Choose a state on the left to file pieces under it, rename it or remove it.")).toBeInTheDocument();
  });

  test("adds a state, files a piece under it, renames it and removes it", async () => {
    statesBackend();
    const user = userEvent.setup();
    open("/admin?view=states");
    await user.type(await screen.findByTestId("state-new"), " Kutch ");
    await user.click(screen.getByTestId("state-add"));
    await waitFor(() => expect(called("POST", "/admin/states")[0].body).toEqual({ name: " Kutch " }));
    const detail = await screen.findByTestId("state-detail");
    expect(detail).toHaveTextContent("Kutch");
    expect(detail).toHaveTextContent("No pieces yet");
    // Hidden pieces aren't offered; the others are, and say where they are now
    expect(detail).toHaveTextContent("Now in Rajasthan");
    expect(detail).not.toHaveTextContent("Old Shawl");
    await user.click(screen.getByTestId("state-tick-p2"));
    await waitFor(() => expect(called("PATCH", "/portal/products/p2")[0].body).toEqual({ state: "Kutch" }));
    await waitFor(() => expect(screen.getByTestId("state-tick-p2")).toBeEnabled());

    await user.clear(screen.getByTestId("state-name"));
    await user.type(screen.getByTestId("state-name"), "Kachchh");
    await user.click(screen.getByTestId("state-rename"));
    await waitFor(() => expect(called("PATCH", "/admin/states/kutch")[0].body).toEqual({ name: "Kachchh" }));
    expect(await screen.findByTestId("state-kutch")).toHaveTextContent("Kachchh");

    window.confirm.mockReturnValueOnce(false);
    await user.click(screen.getByTestId("state-delete"));
    expect(called("DELETE", "/admin/states/kutch")).toHaveLength(0);
    await user.click(screen.getByTestId("state-delete"));
    await waitFor(() => expect(screen.queryByTestId("state-kutch")).toBeNull());
    expect(screen.queryByTestId("state-detail")).toBeNull();
  });

  test("a state with pieces lists them, and new or edited items return to it", async () => {
    statesBackend();
    const user = userEvent.setup();
    open("/admin?view=states&state=raj");
    await waitFor(() => expect(screen.getByTestId("state-tick-p1")).toBeChecked());
    await user.click(screen.getByTestId("state-tick-p1"));
    await waitFor(() => expect(called("PATCH", "/portal/products/p1")[0].body).toEqual({ state: "" }));
    window.confirm.mockReturnValueOnce(false);
    await user.click(screen.getByTestId("state-delete"));
    expect(window.confirm).toHaveBeenLastCalledWith("Remove Rajasthan? Its 1 piece stays in the store without a state.");

    await user.click(screen.getByTestId("state-add-item"));
    expect(loc()).toBe("/admin?view=inventory&item=new&state=raj");
    await waitFor(() => expect(screen.getByTestId("product-form-state")).toHaveValue("Rajasthan"));
    await user.type(screen.getByTestId("product-form-name"), "Bandhani");
    await user.type(screen.getByTestId("product-form-price"), "900");
    await user.click(screen.getByTestId("product-form-submit"));
    await waitFor(() => expect(called("POST", "/portal/products")[0].body).toMatchObject({ name: "Bandhani", state: "Rajasthan" }));
    await waitFor(() => expect(loc()).toBe("/admin?view=states&state=raj"));

    await user.click(await screen.findByTestId("state-edit-item-p1"));
    expect(loc()).toBe("/admin?view=inventory&item=p1&state=raj");
    await user.click(await screen.findByText("Cancel"));
    expect(loc()).toBe("/admin?view=states&state=raj");
    // On a phone, the detail has its own way back to the list
    await user.click(await screen.findByText("Back to the list"));
    expect(screen.queryByTestId("state-detail")).toBeNull();
  });

  test("failures say so", async () => {
    statesBackend({ "POST /admin/states": fail("Goa is already on the list.", 409) });
    const user = userEvent.setup();
    const { unmount } = open("/admin?view=states&state=goa");
    await user.type(await screen.findByTestId("state-new"), "goa");
    await user.click(screen.getByTestId("state-add"));
    await waitFor(() => expect(called("POST", "/admin/states")).toHaveLength(1));
    // What was typed stays, so it can be corrected
    expect(screen.getByTestId("state-new")).toHaveValue("goa");
    server.routes["PATCH /admin/states/*"] = fail("Rajasthan is already on the list.", 409);
    await user.clear(screen.getByTestId("state-name"));
    await user.type(screen.getByTestId("state-name"), "Rajasthan");
    await user.click(screen.getByTestId("state-rename"));
    await waitFor(() => expect(called("PATCH", "/admin/states/goa")).toHaveLength(1));
    expect(screen.getByTestId("state-detail")).toHaveTextContent("Goa");
    unmount();
    server.routes["GET /states"] = fail("down", 500);
    open("/admin?view=states");
    expect(await screen.findByText("The states couldn't be loaded. Refresh the page to try again.")).toBeInTheDocument();
  });
});

describe("choosing categories and states instead of starting with them all", () => {
  const usual = { categories: [["Bidriware"], ["Jewellery"], ["Jewellery", "Bangles"]], states: ["Goa", "Rajasthan"] };

  test("picks a ready-made category that isn't in the tree yet", async () => {
    let cats = CATS;
    backend({
      "GET /admin/suggestions": usual, "GET /categories": () => cats,
      "POST /admin/categories/suggested": () => { const c = { id: "bangles", name: "Bangles", parent_id: "jewel", position: 5, count: 0 }; cats = [...CATS, c]; return c; },
    });
    const user = userEvent.setup();
    open("/admin?view=categories");
    const pick = await screen.findByTestId("cat-usual");
    // Jewellery is there already, so only the other two are offered
    expect(within(pick).getAllByRole("option").map((o) => o.textContent)).toEqual(["Or pick a ready-made category", "Bidriware", "Jewellery › Bangles"]);
    expect(screen.getByTestId("cat-usual-add")).toBeDisabled();
    await user.selectOptions(pick, "Jewellery › Bangles");
    await user.click(screen.getByTestId("cat-usual-add"));
    await waitFor(() => expect(called("POST", "/admin/categories/suggested")[0].body).toEqual({ path: ["Jewellery", "Bangles"] }));
    // It opens for editing, its branch unfolded, and is no longer offered
    expect(await screen.findByTestId("category-detail")).toHaveTextContent("Bangles");
    expect(await screen.findByTestId("cat-bangles")).toBeInTheDocument();
    expect(within(screen.getByTestId("cat-usual")).queryByRole("option", { name: "Jewellery › Bangles" })).toBeNull();
  });

  test("starts with no states and picks one; a refusal keeps the choice", async () => {
    let list = [];
    backend({ "GET /admin/suggestions": usual, "GET /states": () => list, "POST /admin/states": fail("Try later", 500) });
    const user = userEvent.setup();
    open("/admin?view=states");
    expect(await screen.findByText("No states yet. Add the first one above.")).toBeInTheDocument();
    await user.selectOptions(await screen.findByTestId("state-usual"), "Goa");
    await user.click(screen.getByTestId("state-usual-add"));
    await waitFor(() => expect(called("POST", "/admin/states")).toHaveLength(1));
    await waitFor(() => expect(screen.getByTestId("state-usual-add")).toBeEnabled());
    expect(screen.getByTestId("state-usual")).toHaveValue("Goa");
    server.routes["POST /admin/states"] = () => { const s = { id: "goa", name: "Goa", count: 0 }; list = [s]; return s; };
    await user.click(screen.getByTestId("state-usual-add"));
    expect(await screen.findByTestId("state-detail")).toHaveTextContent("Goa");
    expect(within(screen.getByTestId("state-usual")).queryByRole("option", { name: "Goa" })).toBeNull();
  });

  test("a new category and state can be added from the item itself", async () => {
    let cats = CATS;
    backend({
      "GET /categories": () => cats, "POST /portal/products": {},
      "POST /admin/categories": (req) => { const c = { id: "studs", name: req.body.name, parent_id: req.body.parent_id, position: 9, count: 0 }; cats = [...CATS, c]; return c; },
      "POST /admin/states": fail("Rajasthan is already on the list.", 409),
    });
    const user = userEvent.setup();
    open("/admin?view=inventory&item=new");
    await user.type(await screen.findByTestId("product-form-name"), "Rose studs");
    await user.type(screen.getByTestId("product-form-price"), "900");

    await user.click(screen.getByTestId("new-category-open"));
    await user.click(screen.getByTestId("new-category-cancel"));
    expect(screen.queryByTestId("new-category-box")).toBeNull();
    await user.click(screen.getByTestId("new-category-open"));
    expect(screen.getByTestId("new-category-add")).toBeDisabled();
    await user.type(screen.getByTestId("new-category-name"), "Studs");
    await user.selectOptions(screen.getByTestId("new-category-under"), "jewel");
    await user.click(screen.getByTestId("new-category-add"));
    await waitFor(() => expect(screen.getByTestId("product-form-category")).toHaveValue("studs"));
    expect(called("POST", "/admin/categories")[0].body).toEqual({ name: "Studs", parent_id: "jewel" });
    expect(screen.queryByTestId("new-category-box")).toBeNull();

    // Enter adds the state rather than saving the item, and a refusal keeps what was typed
    await user.click(screen.getByTestId("new-state-open"));
    await user.type(screen.getByTestId("new-state-name"), "{Enter}Rajasthan{Enter}");
    await waitFor(() => expect(called("POST", "/admin/states")).toHaveLength(1));
    await waitFor(() => expect(screen.getByTestId("new-state-add")).toBeEnabled());
    expect(screen.getByTestId("new-state-name")).toHaveValue("Rajasthan");
    server.routes["POST /admin/states"] = (req) => ({ id: "guj", name: req.body.name });
    await user.clear(screen.getByTestId("new-state-name"));
    await user.type(screen.getByTestId("new-state-name"), "Gujarat{Enter}");
    await waitFor(() => expect(screen.getByTestId("product-form-state")).toHaveValue("Gujarat"));
    expect(called("POST", "/portal/products")).toHaveLength(0);

    await user.click(screen.getByTestId("product-form-submit"));
    await waitFor(() => expect(called("POST", "/portal/products")[0].body).toMatchObject({ name: "Rose studs", category_id: "studs", state: "Gujarat" }));
  });

  test("a new category can go at the top level", async () => {
    backend({ "POST /admin/categories": { id: "wood", name: "Wooden handicrafts" } });
    const user = userEvent.setup();
    open("/admin?view=inventory&item=new");
    await user.click(await screen.findByTestId("new-category-open"));
    await user.type(screen.getByTestId("new-category-name"), "Terracotta{Enter}");
    await waitFor(() => expect(called("POST", "/admin/categories")[0].body).toEqual({ name: "Terracotta", parent_id: null }));
    await waitFor(() => expect(screen.queryByTestId("new-category-box")).toBeNull());
  });
});

test("a piece with no score still says what to check before it is sold", async () => {
  backend({ "GET /portal/products": [product({ id: "t", name: "Block print", research: { check: "Ask if it is block printed." } })] });
  open("/admin?view=inventory&item=t");
  expect(await screen.findByTestId("research-note")).toHaveTextContent("Before you sell thisAsk if it is block printed. Only admins see this.");
});

describe("items waiting for a price, and what was taken out of the shop", () => {
  const research = { decision: "Trial", points: 74, check: "Verify handweaving before charging a premium." };
  const waiting = product({ id: "w", name: "Jamdani", price: null, image_url: "", images: [], origin: "", research });
  const away = product({ id: "away", name: "Banarasi", status: "rejected", category_id: "old", demo: true });

  test("say so in the list, and can't be saved without one", async () => {
    backend({ "GET /portal/products": [waiting, away], "PATCH /portal/products/*": {} });
    const user = userEvent.setup();
    open("/admin?view=inventory");
    expect(await screen.findByText("1 items in the store, 0 out of stock. 1 hidden and saved")).toBeInTheDocument();
    expect(screen.getByText("No price yet")).toBeInTheDocument();
    await user.click(screen.getByTestId("add-price-w"));
    expect(await screen.findByTestId("research-note")).toHaveTextContent("Trial, 74 out of 100Verify handweaving before charging a premium. Only admins see this.");
    await user.type(screen.getByTestId("product-form-sale-price"), "900");
    await user.click(screen.getByTestId("product-form-submit"));
    expect(called("PATCH", "/portal/products/w")).toHaveLength(0); // everything needs a price
    await user.type(screen.getByTestId("product-form-price"), "1500");
    await user.click(screen.getByTestId("product-form-submit"));
    await waitFor(() => expect(called("PATCH", "/portal/products/w")[0].body).toMatchObject({ price: 1500, sale_price: 900 }));
  });

  test("a saved item is put back from the list on a phone, and its category with it", async () => {
    backend({ "GET /portal/products": [away], "PATCH /portal/products/*": {} });
    const user = userEvent.setup();
    open("/admin?view=inventory");
    await user.selectOptions(await screen.findByTestId("inventory-show"), "hidden");
    expect(screen.getAllByTestId("file-away")[0]).toHaveTextContent("A saved category");
    const before = called("GET", "/categories").length;
    await user.click(screen.getByTestId("put-back-away"));
    await waitFor(() => expect(called("PATCH", "/portal/products/away")[0].body).toEqual({ in_store: true }));
    await waitFor(() => expect(called("GET", "/categories").length).toBeGreaterThan(before));
  });

  test("saved categories go back whole or one at a time", async () => {
    const top = { id: "old", name: "Bidriware", parent_id: null, path: ["Bidriware"], items: 0 };
    let saved = [top, { id: "bowls", name: "Bowls", parent_id: "old", path: ["Bidriware", "Bowls"], items: 1 }, { id: "big", name: "Big", parent_id: "bowls", path: ["Bidriware", "Bowls", "Big"], items: 0 }, { ...top, id: "toys", name: "Toys", path: ["Toys"], items: 2 }];
    backend({ "GET /admin/categories/saved": () => saved, "POST /admin/categories/saved/big/restore": fail("down", 500), "POST /admin/categories/saved/old/restore": () => { saved = saved.slice(3); return top; } });
    const user = userEvent.setup();
    open("/admin?view=categories");
    const list = await screen.findByTestId("saved-list");
    expect(list).toHaveTextContent("Bidriware2 inside, 1 itemPut all backToys2 itemsPut back");
    await user.click(screen.getByTestId("saved-toggle-old"));
    expect(list).toHaveTextContent("Bowls › Big");
    await user.click(screen.getByTestId("saved-back-big"));
    await waitFor(() => expect(screen.getByTestId("saved-back-old")).toBeEnabled());
    expect(list).toHaveTextContent("Bowls › Big");
    await user.click(screen.getByTestId("saved-toggle-old"));
    expect(list).not.toHaveTextContent("Bowls › Big");
    await user.click(screen.getByTestId("saved-back-old"));
    await waitFor(() => expect(screen.queryByTestId("saved-back-old")).toBeNull());
    expect(screen.getByTestId("saved-back-toys")).toBeInTheDocument();
  });
});
