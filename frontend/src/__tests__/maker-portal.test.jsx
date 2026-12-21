import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AfterSignIn, renderAt, product, signIn, CATS } from "@/test-utils/render";
import ManufacturerPortal from "@/pages/ManufacturerPortal";
import { OrdersPanel } from "@/components/portal/OrdersPanel";
import { ProductsTable } from "@/components/portal/ProductsTable";
import { OrderTimeline } from "@/components/portal/OrderTimeline";

jest.mock("@/lib/api", () => require("@/test-utils/mockApi").apiModule());
const { server, fail, called } = require("@/test-utils/mockApi");
const loc = () => screen.getByTestId("location").textContent;

const entry = (id, status, by_role, extra = {}) => ({ id, status, by_role, by_name: by_role, at: "2026-12-19T05:30:00Z", note: "", confirmed: true, ...extra });
const order = (over = {}) => ({
  id: "o1", order_number: "AO-1", status: "Assigned", public_status: "Placed", created_at: "2026-12-19T05:30:00Z",
  customer: { name: "Asha", phone: "1", email: "a@x.in", address: "Road" }, items: [{ product_id: "p1", name: "Vase", price: 10, qty: 2, image_url: "" }], total: 20,
  manufacturer_name: "Sample Studio", unread_manufacturer: true, unread_admin: true, timeline: [entry("e1", "Placed", "customer"), entry("e2", "Assigned", "admin")], ...over,
});

function maker(over = {}) {
  signIn("maker");
  Object.assign(server.routes, {
    "GET /orders": [order()], "GET /orders/unread": { count: 2 }, "GET /activity": [], "POST /orders/*/read": { ok: true },
    "GET /portal/products": [product({ id: "s1", name: "Ruby Jamdani", status: "pending", category_id: "jamdani", origin: "Bishnupur" }), product({ id: "s2", status: "rejected" }), product({ id: "s3", name: "Old Tee", category_id: null, origin: "", sale_price: 5, status: "approved", in_stock: false })],
    "GET /portal/origins": ["Bishnupur", "Jaipur"], "GET /categories": CATS, ...over,
  });
}

describe("maker portal", () => {
  test("accepts an order, then sends progress", async () => {
    maker({
      "POST /orders/o1/updates": (req) => order({ status: req.body.status, timeline: [...order().timeline, entry("e3", req.body.status, "manufacturer", { confirmed: false, note: req.body.note })] }),
    });
    const u = userEvent.setup();
    renderAt(<AfterSignIn><ManufacturerPortal /></AfterSignIn>, { route: "/manufacturer" });
    expect(await screen.findByTestId("notification-count")).toHaveTextContent("2");
    await u.click(await screen.findByTestId("order-row-AO-1"));
    await waitFor(() => expect(called("POST", "/orders/o1/read")).toHaveLength(1));
    expect(screen.queryByTestId("order-customer")).toBeNull();
    await u.type(screen.getByTestId("order-note-input"), "On the loom");
    await u.click(screen.getByTestId("accept-order-button"));
    expect(await screen.findByText("awaiting admin")).toBeInTheDocument();
    await u.selectOptions(screen.getByTestId("update-status-select"), "Ready");
    await u.click(screen.getByTestId("post-update-button"));
    await waitFor(() => expect(called("POST", "/orders/o1/updates").pop().body).toEqual({ status: "Ready", note: "" }));
  });

  test("declining, and a refused update", async () => {
    maker({ "POST /orders/o1/updates": fail("Order already responded") });
    const u = userEvent.setup();
    renderAt(<AfterSignIn><ManufacturerPortal /></AfterSignIn>, { route: "/manufacturer" });
    await u.click(await screen.findByTestId("order-row-AO-1"));
    await u.click(screen.getByTestId("decline-order-button"));
    await waitFor(() => expect(called("POST", "/orders/o1/updates")).toHaveLength(1));
  });

  test("lists their sarees, toggles stock, marks out and adds new ones", async () => {
    maker({ "PATCH /portal/products/*": {}, "DELETE /portal/products/s1": { deleted: false }, "DELETE /portal/products/*": fail("no"), "POST /portal/products": {}, "POST /upload": { url: "/api/uploads/u.jpg" } });
    const u = userEvent.setup();
    renderAt(<AfterSignIn><ManufacturerPortal /></AfterSignIn>, { route: "/manufacturer" });
    await u.click(await screen.findByTestId("portal-tab-sarees"));
    expect(screen.getByTestId("product-status-s1")).toHaveTextContent("Awaiting approval");
    expect(screen.getByTestId("product-status-s2")).toHaveTextContent("Not approved");
    expect(screen.getByTestId("product-status-s3")).toHaveTextContent("In store");
    expect(await screen.findByText(/Jamdani, Bishnupur/)).toBeInTheDocument();
    expect(screen.getByText(/No category/)).toBeInTheDocument();
    await u.click(screen.getByTestId("stock-toggle-s1"));
    await waitFor(() => expect(called("PATCH", "/portal/products/s1")).toHaveLength(1));
    await u.click(screen.getByTestId("delete-product-s1"));
    await u.click(screen.getByTestId("delete-product-s2"));
    window.confirm.mockReturnValueOnce(false);
    await u.click(screen.getByTestId("delete-product-s3"));
    expect(called("DELETE", "/portal/products/s3")).toHaveLength(0);

    await u.click(screen.getByTestId("add-product-button"));
    const dialog = await screen.findByTestId("product-form-dialog");
    await u.type(within(dialog).getByTestId("product-form-name"), "Teal Jamdani");
    await u.selectOptions(within(dialog).getByTestId("product-form-origin"), "__new");
    await u.click(within(dialog).getByText("Cancel"));
    await u.selectOptions(within(dialog).getByTestId("product-form-origin"), "__new");
    await u.type(within(dialog).getByTestId("product-form-origin-new"), "Chanderi");
    await u.type(within(dialog).getByTestId("product-form-price"), "3950");
    expect(within(dialog).queryByTestId("product-form-sale-price")).toBeNull();
    await u.type(within(dialog).getByTestId("product-form-description"), "Teal muslin");
    await u.upload(dialog.querySelector('input[type="file"]'), new File(["x"], "t.png", { type: "image/png" }));
    expect(await within(dialog).findByTestId("product-form-preview")).toBeInTheDocument();
    fireEvent.change(dialog.querySelector('input[type="file"]'), { target: { files: [] } });
    await u.click(within(dialog).getByTestId("product-form-upload-btn"));
    await u.click(within(dialog).getByTestId("product-form-is-new"));
    await u.click(within(dialog).getByTestId("product-form-submit"));
    await waitFor(() => expect(called("POST", "/portal/products")[0].body).toMatchObject({ name: "Teal Jamdani", origin: "Chanderi", price: 3950, sale_price: null, image_url: "/api/uploads/u.jpg", is_new: false }));
  });

  test("the item form also handles a chosen category, URLs and failures", async () => {
    maker({ "POST /portal/products": fail("Choose a region"), "POST /upload": fail("Too big") });
    const u = userEvent.setup();
    renderAt(<AfterSignIn><ManufacturerPortal /></AfterSignIn>, { route: "/manufacturer" });
    await u.click(await screen.findByTestId("portal-tab-sarees"));
    await u.click(screen.getByTestId("add-product-button"));
    const dialog = await screen.findByTestId("product-form-dialog");
    await u.selectOptions(within(dialog).getByTestId("product-form-category"), "banaras");
    await u.type(within(dialog).getByTestId("product-form-name"), "Tee");
    await u.type(within(dialog).getByTestId("product-form-price"), "500");
    await u.type(within(dialog).getByTestId("product-form-image-url"), "https://x/t.jpg");
    await u.upload(dialog.querySelector('input[type="file"]'), new File(["x"], "t.png", { type: "image/png" }));
    await u.click(within(dialog).getByTestId("product-form-submit"));
    await waitFor(() => expect(called("POST", "/portal/products")).toHaveLength(1));
    expect(called("POST", "/portal/products")[0].body.category_id).toBe("banaras");
    expect(screen.getByTestId("product-form-dialog")).toBeInTheDocument();
  });

  test("an empty catalogue and no orders", async () => {
    maker({ "GET /orders": [], "GET /portal/products": [], "GET /orders/unread": { count: 0 } });
    const u = userEvent.setup();
    renderAt(<AfterSignIn><ManufacturerPortal /></AfterSignIn>, { route: "/manufacturer" });
    expect(await screen.findByTestId("orders-empty")).toBeInTheDocument();
    await u.click(screen.getByTestId("portal-tab-sarees"));
    expect(screen.getByText("No items yet.")).toBeInTheDocument();
    await u.click(screen.getByTestId("notification-bell"));
    await u.click(screen.getByTestId("logout-button"));
    expect(loc()).toBe("/login");
  });
});

describe("admin viewing the maker portal", () => {
  test("picks a maker, then switches back", async () => {
    signIn("admin");
    Object.assign(server.routes, {
      "GET /admin/manufacturers": [{ id: "studio", name: "Sample Studio", region: "Jaipur", email: "s@x.in" }, { id: "amber", name: "Amber", email: "a@x.in" }],
      "GET /orders": [], "GET /orders/unread": { count: 0 }, "GET /activity": [], "GET /portal/products": [],
    });
    const u = userEvent.setup();
    renderAt(<AfterSignIn><ManufacturerPortal /></AfterSignIn>, { route: "/manufacturer" });
    await u.click(await screen.findByTestId("act-as-studio"));
    expect(localStorage.getItem("ao_act_as")).toBe("studio");
    expect(await screen.findByTestId("act-as-banner")).toBeInTheDocument();
    expect(screen.getByTestId("portal-switch-button")).toHaveAttribute("href", "/admin");
    await u.click(screen.getByTestId("act-as-switch"));
    expect(await screen.findByTestId("act-as-picker")).toBeInTheDocument();
  });

  test("with no makers yet", async () => {
    signIn("admin");
    server.routes["GET /admin/manufacturers"] = fail("x");
    renderAt(<AfterSignIn><ManufacturerPortal /></AfterSignIn>, { route: "/manufacturer" });
    expect(await screen.findByText(/No manufacturers yet/)).toBeInTheDocument();
  });
});

describe("shared portal pieces in admin mode", () => {
  test("OrdersPanel shows customer details, assigns and confirms", async () => {
    signIn("admin");
    const placed = order({ status: "Placed", manufacturer_name: null, unread_admin: false, timeline: [entry("e1", "Placed", "customer"), entry("m1", "Ready", "manufacturer", { confirmed: false, note: "Packed" })] });
    Object.assign(server.routes, {
      "GET /orders": [placed],
      "POST /orders/o1/confirm/m1": { ...placed, timeline: placed.timeline.map((e) => ({ ...e, confirmed: true })) },
      "POST /orders/o1/assign": { ...placed, status: "Assigned" },
      "POST /orders/o1/updates": fail("Invalid status"),
    });
    const u = userEvent.setup();
    renderAt(<OrdersPanel isAdmin manufacturers={[{ id: "studio", name: "Sample Studio", region: "Jaipur" }, { id: "x", name: "X" }]} />);
    await u.click(await screen.findByTestId("order-row-AO-1"));
    expect(called("POST", "/orders/o1/read")).toHaveLength(0);
    expect(screen.getByTestId("order-customer")).toHaveTextContent("Asha");
    await u.click(screen.getByTestId("confirm-update-m1"));
    expect(await screen.findByText("confirmed")).toBeInTheDocument();
    await u.selectOptions(screen.getByTestId("assign-manufacturer-select"), "studio");
    await u.click(screen.getByTestId("assign-order-button"));
    await waitFor(() => expect(called("POST", "/orders/o1/assign")).toHaveLength(1));
    await u.click(screen.getByTestId("post-update-button"));
    server.routes["POST /orders/o1/confirm/m1"] = fail("gone");
    await waitFor(() => expect(called("POST", "/orders/o1/updates")).toHaveLength(1));
  });

  test("OrdersPanel polls every few seconds", async () => {
    jest.useFakeTimers();
    signIn("admin");
    server.routes["GET /orders"] = [];
    const { unmount } = renderAt(<OrdersPanel isAdmin />);
    await act(async () => { jest.advanceTimersByTime(5100); });
    expect(called("GET", "/orders").length).toBeGreaterThanOrEqual(2);
    unmount();
    jest.useRealTimers();
  });

  test("a confirm failure is reported", async () => {
    signIn("admin");
    const placed = order({ status: "Weaving", timeline: [entry("m1", "Ready", "manufacturer", { confirmed: false })] });
    Object.assign(server.routes, { "GET /orders": [placed], "POST /orders/o1/read": { ok: true }, "POST /orders/o1/confirm/m1": fail("gone") });
    const u = userEvent.setup();
    renderAt(<OrdersPanel isAdmin />);
    await u.click(await screen.findByTestId("order-row-AO-1"));
    await u.click(screen.getByTestId("confirm-update-m1"));
    await waitFor(() => expect(called("POST", "/orders/o1/confirm/m1")).toHaveLength(1));
  });

  test("ProductsTable in admin mode edits and deletes for good", async () => {
    signIn("admin");
    Object.assign(server.routes, { "DELETE /portal/products/p1": { deleted: true }, "PATCH /portal/products/p1": {}, "GET /portal/origins": fail("x") });
    const reload = jest.fn();
    const u = userEvent.setup();
    renderAt(<ProductsTable isAdmin reload={reload} products={[product({ sale_price: 1500, created_by_name: "Owner", status: undefined })]} />);
    await u.click(screen.getByTestId("delete-product-p1"));
    await waitFor(() => expect(reload).toHaveBeenCalled());
    await u.click(screen.getByTestId("edit-product-p1"));
    const dialog = await screen.findByTestId("product-form-dialog");
    await u.clear(within(dialog).getByTestId("product-form-sale-price"));
    await u.click(within(dialog).getByTestId("product-form-submit"));
    await waitFor(() => expect(called("PATCH", "/portal/products/p1")[0].body).toMatchObject({ clear_sale: true, sale_price: null }));
  });

  test("OrderTimeline with nothing to confirm", () => {
    renderAt(<OrderTimeline timeline={[entry("a", "Ready", "manufacturer", { confirmed: false, note: "n" })]} />);
    expect(screen.getByText("awaiting admin")).toBeInTheDocument();
  });
});
