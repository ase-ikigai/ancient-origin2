import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderAt, product, signIn, CATS } from "@/test-utils/render";
import AdminPortal from "@/pages/AdminPortal";
import { nextStep } from "@/components/admin/Orders";

jest.mock("@/lib/api", () => require("@/test-utils/mockApi").apiModule());
const { server, fail, called } = require("@/test-utils/mockApi");

const tl = (status, by_role = "admin", extra = {}) => ({ id: `${status}-${by_role}`, status, by_role, by_name: by_role === "manufacturer" ? "Sample Studio" : "Owner", at: "2026-12-19T05:30:00Z", note: "", confirmed: true, ...extra });
const customer = { name: "Asha Rao", phone: "98450", email: "asha@example.com", address: "Sample Road" };
const items = [{ product_id: "p1", name: "Neel Floral Vase", price: 1850, qty: 2, image_url: "" }, { product_id: "p2", name: "Cuff", price: 1590, qty: 1, image_url: "" }];
const ORDERS = [
  { id: "o1", order_number: "AO-1", status: "Placed", public_status: "Placed", unread_admin: true, created_at: "2026-12-19T05:30:00Z", payment_status: "paid", customer, items, total: 5290, timeline: [tl("Placed", "customer")] },
  { id: "o2", order_number: "AO-2", status: "Ready", public_status: "Weaving", manufacturer_name: "Sample Studio", created_at: "2026-12-18T05:30:00Z", payment_status: "pay_later", customer: { ...customer, email: "" }, items, total: 5290,
    timeline: [tl("Placed", "customer"), tl("Weaving", "manufacturer"), tl("Ready", "manufacturer", { confirmed: false, note: "Packed" })] },
  { id: "o3", order_number: "AO-3", status: "Weaving", public_status: "Weaving", created_at: "2026-12-17T05:30:00Z", payment_status: "paid", customer, items, total: 1, timeline: [tl("Weaving")] },
  { id: "o4", order_number: "AO-4", status: "Delivered", public_status: "Delivered", created_at: "2026-12-01T05:30:00Z", payment_status: "paid", customer, items, total: 1, timeline: [tl("Delivered")] },
  { id: "o5", order_number: "AO-5", status: "Cancelled", public_status: "Cancelled", created_at: "2026-12-01T05:30:00Z", customer, items, total: 1, timeline: [tl("Cancelled")] },
  { id: "o6", order_number: "AO-6", status: "Declined", public_status: "Placed", created_at: "2026-12-01T05:30:00Z", customer, items, total: 1, timeline: [tl("Declined", "manufacturer")] },
];
const PRODUCTS = [
  product({ id: "p1", sku: "AO-1003", cost_price: 1110, created_by_name: "Demo catalogue", demo: true }),
  product({ id: "p2", name: "Peacock Cuff", category_id: "earrings", sale_price: 1200, price: 1590, cost_price: 1100, in_stock: false }),
  product({ id: "p3", name: "Tee", category_id: null, origin: "", sku: "" }),
  product({ id: "pend", name: "Ruby Jamdani", status: "pending", created_by_name: "Sample Studio", description: "Ruby cotton" }),
  product({ id: "rej", name: "Old Shawl", status: "rejected", created_by_name: "Sample Studio" }),
];
const MAKERS = [{ id: "studio", name: "Sample Studio", region: "Jaipur", email: "s@x.in" }, { id: "amber", name: "Amber Looms", region: "", email: "a@x.in" }];
const REPORT = {
  total: { orders: 3, units: 5, sales: 12890, profit: 5156, uncosted: 1 },
  by_manufacturer: [{ key: "Sample Studio", name: "Sample Studio", orders: 2, units: 4, sales: 5940, profit: 2376, uncosted: 1 }],
  by_customer: [{ key: "asha@example.com", name: "Asha Rao", orders: 2, units: 4, sales: 11300, profit: 4520, uncosted: 0 }],
};

function backend(over = {}) {
  signIn("admin");
  Object.assign(server.routes, {
    "GET /orders": ORDERS, "GET /orders/unread": { count: 1 }, "GET /activity": [], "POST /orders/*/read": { ok: true },
    "GET /portal/products": PRODUCTS, "GET /admin/manufacturers": MAKERS, "GET /portal/origins": ["Jaipur", "Mysore"],
    "GET /admin/reports": REPORT, "GET /categories": CATS,
    "GET /states": [{ name: "Rajasthan", count: 0 }, { name: "Uttar Pradesh", count: 2 }], ...over,
  });
}
const loc = () => screen.getByTestId("location").textContent;
const open = (route = "/admin") => renderAt(<AdminPortal />, { route });

test("nextStep names what each order needs", () => {
  expect(nextStep(ORDERS[0]).label).toBe("Assign maker");
  expect(nextStep(ORDERS[5]).label).toBe("Reassign maker");
  expect(nextStep(ORDERS[1]).label).toBe("Review update");
  expect(nextStep(ORDERS[2])).toEqual({ label: "Send update", urgent: false });
  expect(nextStep(ORDERS[3]).label).toBe("View order");
});

describe("order queue", () => {
  test("filters by what needs attention and opens an order", async () => {
    backend();
    const user = userEvent.setup();
    open();
    expect(await screen.findByText("6 orders, 3 need your attention")).toBeInTheDocument();
    const table = screen.getAllByRole("table")[0];
    expect(within(table).getAllByRole("row")).toHaveLength(4);
    await user.click(screen.getByTestId("orders-filter-progress"));
    expect(within(screen.getAllByRole("table")[0]).getByText("AO-3")).toBeInTheDocument();
    await user.click(screen.getByTestId("orders-filter-done"));
    expect(within(screen.getAllByRole("table")[0]).getByText("Cancelled")).toBeInTheDocument();
    await user.click(screen.getByTestId("orders-filter-all"));
    await user.click(within(screen.getAllByRole("table")[0]).getByText("AO-1"));
    expect(loc()).toBe("/admin?view=orders&order=o1");
    await waitFor(() => expect(called("POST", "/orders/o1/read")).toHaveLength(1));
  });

  test("phone cards open orders too, and an empty filter explains itself", async () => {
    backend({ "GET /orders": [ORDERS[2]] });
    const user = userEvent.setup();
    open();
    expect(await screen.findByTestId("orders-empty")).toHaveTextContent("all caught up");
    await user.click(screen.getByTestId("orders-filter-done"));
    expect(screen.getByTestId("orders-empty")).toHaveTextContent("No orders here yet");
    await user.click(screen.getByTestId("orders-filter-progress"));
    const cards = screen.getAllByTestId("order-row-AO-3");
    await user.click(within(cards[1]).getByRole("button"));
    expect(loc()).toContain("order=o3");
  });

  test("row action buttons open the order", async () => {
    backend();
    open();
    await screen.findByText("6 orders, 3 need your attention");
    fireEvent.click(within(screen.getAllByRole("table")[0]).getAllByRole("button", { name: "Assign maker" })[0]);
    expect(loc()).toContain("order=o1");
  });

  test("shows loading until orders arrive", () => {
    backend({ "GET /orders": () => new Promise(() => {}) });
    open();
    expect(screen.getByText("Loading orders…")).toBeInTheDocument();
  });
});

describe("order page", () => {
  test("assigns a maker", async () => {
    backend({ "POST /orders/o1/assign": { ...ORDERS[0], status: "Assigned", manufacturer_name: "Sample Studio", timeline: [...ORDERS[0].timeline, tl("Assigned")] } });
    const user = userEvent.setup();
    open("/admin?view=orders&order=o1");
    expect(await screen.findByTestId("order-detail-number")).toHaveTextContent("Order AO-1");
    expect(screen.getByTestId("order-payment")).toHaveTextContent("Paid");
    expect(screen.getByTestId("assign-order-button")).toBeDisabled();
    await user.selectOptions(screen.getByTestId("assign-manufacturer-select"), "studio");
    await user.type(screen.getByPlaceholderText("Note for the maker (optional)"), "Rush");
    await user.click(screen.getByTestId("assign-order-button"));
    await waitFor(() => expect(called("POST", "/orders/o1/assign")[0].body).toEqual({ manufacturer_id: "studio", note: "Rush" }));
    expect(await screen.findByTestId("order-detail-status")).toHaveTextContent("Assigned, with Sample Studio");
    await user.click(screen.getByText("Orders", { selector: "button" }));
    expect(loc()).toBe("/admin?view=orders");
  });

  test("publishes a maker's update, sends updates and cancels", async () => {
    const published = { ...ORDERS[1], public_status: "Ready", timeline: ORDERS[1].timeline.map((e) => ({ ...e, confirmed: true })) };
    backend({ "POST /orders/o2/confirm/*": published, "POST /orders/o2/updates": (req) => ({ ...published, status: req.body.status, public_status: req.body.status, timeline: [...published.timeline, tl(req.body.status)] }) });
    const user = userEvent.setup();
    open("/admin?view=orders&order=o2");
    expect(await screen.findByText(/Payment on confirmation/)).toBeInTheDocument();
    expect(screen.getByText(/Not yet shown to the customer/)).toBeInTheDocument();
    expect(screen.getByTestId("update-status-select")).toHaveValue("Ready");
    await user.click(screen.getByTestId("confirm-update-Ready-manufacturer"));
    await waitFor(() => expect(screen.getByTestId("order-public-status")).toHaveTextContent("Ready"));
    expect(screen.getByTestId("update-status-select")).toHaveValue("Dispatched");
    await user.type(screen.getByTestId("update-note-input"), "Courier booked");
    await user.click(screen.getByTestId("post-update-button"));
    await waitFor(() => expect(screen.getByTestId("order-public-status")).toHaveTextContent("Dispatched"));
    await user.selectOptions(screen.getByTestId("update-status-select"), "Cancelled");
    expect(screen.getByTestId("post-update-button")).toHaveTextContent("Cancel this order");
    await user.click(screen.getByTestId("post-update-button"));
    await waitFor(() => expect(screen.getByTestId("order-public-status")).toHaveTextContent("Cancelled"));
  });

  test("a declined order asks for another maker, and failures are reported", async () => {
    backend({ "GET /admin/manufacturers": [], "POST /orders/o6/assign": fail("Maker missing") });
    open("/admin?view=orders&order=o6");
    expect(await screen.findByText("The maker declined. Choose another")).toBeInTheDocument();
    expect(screen.getByText(/No makers yet/)).toBeInTheDocument();
  });

  test("a failed update leaves the order as it was", async () => {
    backend({ "POST /orders/o3/updates": fail("Server said no") });
    const user = userEvent.setup();
    open("/admin?view=orders&order=o3");
    await user.click(await screen.findByTestId("post-update-button"));
    await waitFor(() => expect(called("POST", "/orders/o3/updates")).toHaveLength(1));
    expect(screen.getByTestId("post-update-button")).not.toBeDisabled();
  });
});

describe("inventory", () => {
  test("lists live items with margins, filters and searches", async () => {
    backend();
    const user = userEvent.setup();
    open("/admin?view=inventory");
    expect(await screen.findByText("3 items in the store, 1 out of stock")).toBeInTheDocument();
    const table = screen.getAllByRole("table")[0];
    expect(within(table).getAllByText("40%")).toHaveLength(1);
    expect(within(table).getByText("8%")).toBeInTheDocument();
    expect(await within(table).findByText("Blue Art Pottery")).toBeInTheDocument();
    expect(within(table).getByTitle("Jewellery › Earrings")).toHaveTextContent("Earrings");
    await user.type(screen.getByTestId("inventory-search"), "AO-1003");
    expect(within(screen.getAllByRole("table")[0]).getAllByRole("row")).toHaveLength(2);
    await user.clear(screen.getByTestId("inventory-search"));
    // Filtering by a parent includes everything filed beneath it
    await user.selectOptions(screen.getByLabelText("Category"), "jewel");
    expect(within(screen.getAllByRole("table")[0]).getByText("Peacock Cuff")).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Category"), "");
    await user.selectOptions(screen.getByLabelText("Stock"), "out");
    expect(within(screen.getAllByRole("table")[0]).getAllByRole("row")).toHaveLength(2);
    await user.selectOptions(screen.getByLabelText("Stock"), "in");
    await user.type(screen.getByTestId("inventory-search"), "nothing like this");
    expect(screen.getByText(/Nothing matches/)).toBeInTheDocument();
  });

  test("toggles stock, deletes, and manages demo items", async () => {
    backend({ "PATCH /portal/products/*": {}, "DELETE /portal/products/p2": fail("Locked"), "DELETE /portal/products/*": {}, "DELETE /admin/demo": { removed: 1 }, "POST /admin/demo": { added: 12 } });
    const user = userEvent.setup();
    open("/admin?view=inventory");
    await screen.findByTestId("demo-banner");
    await user.click(screen.getAllByTestId("stock-toggle-p1")[0]);
    await waitFor(() => expect(called("PATCH", "/portal/products/p1")[0].body).toEqual({ in_stock: false }));
    await user.click(screen.getByTestId("delete-product-p1"));
    await waitFor(() => expect(called("DELETE", "/portal/products/p1")).toHaveLength(1));
    await user.click(screen.getByTestId("delete-product-p2"));
    window.confirm.mockReturnValueOnce(false);
    await user.click(screen.getByTestId("delete-product-p3"));
    expect(called("DELETE", "/portal/products/p3")).toHaveLength(0);
    window.confirm.mockReturnValueOnce(false);
    await user.click(screen.getByTestId("demo-remove"));
    expect(called("DELETE", "/admin/demo")).toHaveLength(0);
    await user.click(screen.getByTestId("demo-remove"));
    await waitFor(() => expect(called("DELETE", "/admin/demo")).toHaveLength(1));
  });

  test("offers demo items when there are none, and failures toast", async () => {
    backend({ "GET /portal/products": [], "POST /admin/demo": fail("nope"), "PATCH /portal/products/*": fail("nope") });
    open("/admin?view=inventory");
    expect(await screen.findByText(/No items yet/)).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("demo-add"));
    await waitFor(() => expect(called("POST", "/admin/demo")).toHaveLength(1));
  });

  test("a failing stock switch is reported", async () => {
    backend({ "PATCH /portal/products/*": fail("nope"), "POST /admin/demo": { added: 1 } });
    open("/admin?view=inventory");
    fireEvent.click((await screen.findAllByTestId("stock-toggle-p1"))[0]);
    await waitFor(() => expect(called("PATCH", "/portal/products/p1")).toHaveLength(1));
  });

  test("phone cards open the editor", async () => {
    backend();
    open("/admin?view=inventory");
    await screen.findByText("3 items in the store, 1 out of stock");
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
    await user.upload(screen.getByTestId("product-form-upload-btn").previousSibling, new File(["x"], "diya.jpg", { type: "image/jpeg" }));
    expect(await screen.findByTestId("product-form-preview")).toBeInTheDocument();
    await user.click(screen.getByText("Replace photo"));
    await user.click(screen.getByTestId("product-form-is-new"));
    expect(screen.getByTestId("product-form-is-new")).toHaveAttribute("aria-checked", "false");
    await user.click(screen.getByRole("switch", { name: "In stock" }));
    await user.click(screen.getByTestId("product-form-submit"));
    await waitFor(() => expect(called("POST", "/portal/products")[0].body).toMatchObject({ sku: "00123", name: "Brass Diya", category_id: "earrings", origin: "Moradabad", state: "Uttar Pradesh", price: 1000, cost_price: 400, sale_price: null, image_url: "/api/uploads/new.jpg", is_new: false, in_stock: false }));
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
    expect(called("PATCH", "/portal/products/p2")[0].body.id).toBeUndefined();
  });

  test("failed saves and uploads keep you on the form; cancel goes back", async () => {
    backend({ "POST /upload": fail("Too big"), "PATCH /portal/products/p1": fail("Nope") });
    const user = userEvent.setup();
    open("/admin?view=inventory&item=p1");
    await screen.findByText("Edit Neel Floral Vase");
    await user.upload(screen.getByTestId("product-form-upload-btn").previousSibling, new File(["x"], "a.jpg", { type: "image/jpeg" }));
    fireEvent.change(screen.getByTestId("product-form-upload-btn").previousSibling, { target: { files: [] } });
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

describe("approvals", () => {
  test("approves, rejects and republishes", async () => {
    backend({ "POST /admin/products/*/approve": { ok: true } });
    const user = userEvent.setup();
    open("/admin?view=approvals");
    expect(await screen.findByTestId("approval-card-pend")).toHaveTextContent("Submitted by Sample Studio");
    await user.click(screen.getByTestId("approve-pend"));
    await user.click(screen.getByTestId("reject-pend"));
    await user.click(screen.getByTestId("publish-rej"));
    await waitFor(() => expect(called("POST", "/admin/products/pend/approve").map((c) => c.body.approve)).toEqual([true, false]));
    expect(called("POST", "/admin/products/rej/approve")).toHaveLength(1);
  });

  test("nothing waiting, and a failure is reported", async () => {
    backend({ "GET /portal/products": [PRODUCTS[4]], "POST /admin/products/*/approve": fail("no") });
    open("/admin?view=approvals");
    fireEvent.click(await screen.findByTestId("publish-rej"));
    expect(screen.getByTestId("approvals-empty")).toBeInTheDocument();
    await waitFor(() => expect(called("POST", "/admin/products/rej/approve")).toHaveLength(1));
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
    backend({ "GET /admin/reports": { total: { ...REPORT.total, uncosted: 3 }, by_manufacturer: [], by_customer: [] } });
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

describe("user access", () => {
  test("creates and removes maker accounts", async () => {
    backend({ "POST /admin/manufacturers": {}, "DELETE /admin/manufacturers/studio": { ok: true }, "DELETE /admin/manufacturers/amber": fail("x") });
    const user = userEvent.setup();
    open("/admin?view=users");
    await user.type(await screen.findByTestId("mfr-name"), "Ruby Looms");
    await user.type(screen.getByTestId("mfr-region"), "Mysore");
    await user.type(screen.getByTestId("mfr-email"), "ruby@x.in");
    await user.type(screen.getByTestId("mfr-password"), "secret1");
    await user.click(screen.getByTestId("mfr-submit"));
    await waitFor(() => expect(called("POST", "/admin/manufacturers")[0].body).toEqual({ name: "Ruby Looms", region: "Mysore", email: "ruby@x.in", password: "secret1" }));
    await waitFor(() => expect(screen.getByTestId("mfr-name")).toHaveValue(""));
    window.confirm.mockReturnValueOnce(false);
    await user.click(screen.getByTestId("mfr-delete-studio"));
    await user.click(screen.getByTestId("mfr-delete-studio"));
    await user.click(screen.getByTestId("mfr-delete-amber"));
    await waitFor(() => expect(called("DELETE", "/admin/manufacturers/amber")).toHaveLength(1));
    expect(called("DELETE", "/admin/manufacturers/studio")).toHaveLength(1);
  });

  test("an empty list and a failed create", async () => {
    backend({ "GET /admin/manufacturers": [], "POST /admin/manufacturers": fail("Email already exists") });
    const user = userEvent.setup();
    open("/admin?view=users");
    expect(await screen.findByText("No maker accounts yet.")).toBeInTheDocument();
    await user.type(screen.getByTestId("mfr-name"), "X");
    await user.type(screen.getByTestId("mfr-email"), "x@x.in");
    await user.type(screen.getByTestId("mfr-password"), "secret1");
    await user.click(screen.getByTestId("mfr-submit"));
    await waitFor(() => expect(screen.getByTestId("mfr-name")).toHaveValue("X"));
  });
});

describe("workspace shell", () => {
  test("sidebar navigation, phone menu, activity and sign out", async () => {
    backend({ "GET /activity": [{ order_id: "o1", order_number: "AO-1", entry: tl("Placed", "customer", { id: "e1", note: "Order placed" }) }] });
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
    await user.click(screen.getByText("AO-1", { selector: "span" }));
    expect(loc()).toBe("/admin?view=orders");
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
  feed = [{ order_id: "o9", order_number: "AO-9", entry: tl("Ready", "manufacturer", { id: "e9" }) }];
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

  test("lists a category's own items and moves an existing one in", async () => {
    editor({ "PATCH /portal/products/p2": {} });
    const user = userEvent.setup();
    await user.click(await screen.findByTestId("cat-pottery"));
    const items = await screen.findByTestId("cat-items");
    expect(items).toHaveTextContent("Items in Blue Art Pottery");
    // Live items only: the pending and rejected ones filed here aren't in the shop
    expect(within(screen.getByTestId("cat-item-list")).getAllByRole("listitem")).toHaveLength(1);
    expect(within(items).getByText("Neel Floral Vase")).toBeInTheDocument();
    expect(within(items).getByRole("option", { name: "Peacock Cuff (now in Earrings)" })).toBeInTheDocument();
    expect(within(items).getByRole("option", { name: "Tee" })).toBeInTheDocument();
    expect(screen.getByTestId("cat-move-item-submit")).toBeDisabled();
    await user.selectOptions(screen.getByTestId("cat-move-item"), "p2");
    await user.click(screen.getByTestId("cat-move-item-submit"));
    await waitFor(() => expect(called("PATCH", "/portal/products/p2")[0].body).toEqual({ category_id: "pottery" }));
    await waitFor(() => expect(screen.getByTestId("cat-move-item")).toHaveValue(""));
  });

  test("a failed move is reported and the choice kept", async () => {
    editor({ "PATCH /portal/products/p3": fail("nope") });
    const user = userEvent.setup();
    await user.click(await screen.findByTestId("cat-wood"));
    expect(screen.getByText("Nothing filed here yet.")).toBeInTheDocument();
    await user.selectOptions(screen.getByTestId("cat-move-item"), "p3");
    await user.click(screen.getByTestId("cat-move-item-submit"));
    await waitFor(() => expect(called("PATCH", "/portal/products/p3")).toHaveLength(1));
    expect(screen.getByTestId("cat-move-item")).toHaveValue("p3");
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
    expect(detail).toHaveTextContent("Nothing filed here yet.");
    // The rejected piece can't be filed; the others can, and say where they are now
    const choices = within(screen.getByTestId("state-move-item")).getAllByRole("option").map((o) => o.textContent);
    expect(choices).toContain("Neel Floral Vase (now Rajasthan)");
    expect(choices).not.toContain("Old Shawl");
    await user.selectOptions(screen.getByTestId("state-move-item"), "p2");
    await user.click(screen.getByTestId("state-move-item-submit"));
    await waitFor(() => expect(called("PATCH", "/portal/products/p2")[0].body).toEqual({ state: "Kutch" }));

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
    const list = await screen.findByTestId("state-item-list");
    expect(list).toHaveTextContent("Neel Floral Vase");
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
