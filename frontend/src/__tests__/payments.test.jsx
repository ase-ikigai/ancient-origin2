import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderAt, product, signIn, CATS } from "@/test-utils/render";
import AdminPortal from "@/pages/AdminPortal";
import Store from "@/pages/Store";

jest.mock("@/lib/api", () => require("@/test-utils/mockApi").apiModule());
const { server, fail, called } = require("@/test-utils/mockApi");

const OWNER = { id: "owner", name: "Owner", email: "owner@example.com", main: true, me: true };
const MEERA = { id: "meera", name: "Meera", email: "meera@example.com", main: false, me: false };
const EMPTY = { method: "later", account_name: "", bank_name: "", ifsc: "", upi_id: "", razorpay_key_id: "", account_last4: "", razorpay_secret_saved: false };

function open(view, over = {}) {
  signIn("admin");
  Object.assign(server.routes, {
    "GET /admin/admins": [OWNER, MEERA], "GET /orders": [], "GET /orders/unread": { count: 0 }, "GET /activity": [], "GET /portal/products": [],
    "GET /admin/manufacturers": [], "GET /categories": CATS, "GET /states": [], "GET /portal/origins": [], "POST /orders/*/read": {}, ...over,
  });
  return renderAt(<AdminPortal />, { route: `/admin?view=${view}` });
}

describe("an admin's own payment details", () => {
  test("bank details are saved with the password, and come back masked", async () => {
    const u = userEvent.setup();
    open("payments", { "GET /admin/payout": EMPTY, "PUT /admin/payout": ({ body }) => ({ ...EMPTY, method: body.method, account_name: body.account_name, ifsc: body.ifsc, account_last4: "2222" }) });
    await u.click(await screen.findByTestId("pay-bank"));
    await u.type(screen.getByTestId("pay-account-name"), "Owner Sample");
    await u.type(screen.getByTestId("pay-account-number"), "000011112222");
    await u.type(screen.getByTestId("pay-ifsc"), "SBIN0001234");
    await u.type(screen.getByTestId("pay-password"), "sample-pass-1");
    await u.click(screen.getByTestId("pay-save"));
    await waitFor(() => expect(screen.getByTestId("pay-account-number")).toHaveValue(""));
    expect(screen.getByTestId("pay-account-number")).toHaveAttribute("placeholder", "Saved, ending 2222");
    expect(screen.getByTestId("pay-password")).toHaveValue("");
    expect(screen.getByTestId("pay-bank")).toHaveTextContent("(in use)");
    expect(called("PUT", "/admin/payout")[0].body).toMatchObject({ method: "bank", account_number: "000011112222", password: "sample-pass-1" });
  });

  test("UPI and Razorpay ask for their own details, and a refusal keeps what was typed", async () => {
    const u = userEvent.setup();
    open("payments", { "GET /admin/payout": { ...EMPTY, razorpay_secret_saved: true }, "PUT /admin/payout": fail("That password isn't right", 403) });
    await u.click(await screen.findByTestId("pay-razorpay"));
    expect(screen.getByTestId("pay-rzp-secret")).not.toBeRequired();
    await u.click(screen.getByTestId("pay-upi"));
    await u.type(await screen.findByLabelText("UPI ID"), "owner@bank");
    await u.type(screen.getByTestId("pay-password"), "wrong");
    await u.click(screen.getByTestId("pay-save"));
    await waitFor(() => expect(screen.getByTestId("pay-save")).toBeEnabled());
    expect(screen.getByLabelText("UPI ID")).toHaveValue("owner@bank");
  });

  test("a first Razorpay secret is required, and a failed load says so", async () => {
    const u = userEvent.setup();
    const { unmount } = open("payments", { "GET /admin/payout": EMPTY });
    await u.click(await screen.findByTestId("pay-razorpay"));
    expect(screen.getByTestId("pay-rzp-secret")).toBeRequired();
    unmount();
    open("payments", { "GET /admin/payout": fail("down", 500) });
    expect(await screen.findByText(/couldn't be loaded/)).toBeInTheDocument();
  });
});

describe("several admins", () => {
  test("the main admin adds and removes the others", async () => {
    const u = userEvent.setup();
    open("users", { "POST /admin/admins": MEERA, "DELETE /admin/admins/meera": fail("1 of their orders is still waiting", 409) });
    expect(await screen.findByTestId("admin-row-owner")).toHaveTextContent("Owner, main admin (you)");
    expect(screen.queryByTestId("admin-delete-owner")).toBeNull();
    await u.type(screen.getByTestId("admin-name"), "Ravi");
    await u.type(screen.getByTestId("admin-email"), "ravi@example.com");
    await u.type(screen.getByTestId("admin-password"), "sample-pass-1");
    await u.click(screen.getByTestId("admin-submit"));
    await waitFor(() => expect(screen.getByTestId("admin-name")).toHaveValue(""));
    expect(called("POST", "/admin/admins")[0].body.email).toBe("ravi@example.com");
    window.confirm.mockReturnValueOnce(false);
    await u.click(screen.getByTestId("admin-delete-meera"));
    expect(called("DELETE", "/admin/admins/meera")).toHaveLength(0);
    await u.click(screen.getByTestId("admin-delete-meera"));
    await waitFor(() => expect(called("DELETE", "/admin/admins/meera")).toHaveLength(1));
    await waitFor(() => expect(screen.getByTestId("admin-delete-meera")).toBeEnabled());
  });

  test("other admins see who's who, but can't change admins or the company", async () => {
    const mine = { "GET /admin/admins": [{ ...OWNER, me: false }, { ...MEERA, me: true }] };
    const { unmount } = open("users", mine);
    await screen.findByTestId("admin-row-meera");
    expect(screen.queryByTestId("admin-form")).toBeNull();
    unmount();
    open("company", mine);
    expect(await screen.findByTestId("company-locked")).toHaveTextContent("main admin, Owner");
  });

  test("an item's payments can be given to another admin, but not taken", async () => {
    const u = userEvent.setup();
    const items = { "GET /portal/products": [product({ payee_id: "owner" })], "PATCH /portal/products/p1": {}, "GET /admin/suggestions": { categories: [], states: [] } };
    const { unmount } = open("inventory", items);
    await u.click((await screen.findAllByTestId("edit-product-p1"))[0]);
    const pick = await screen.findByTestId("product-form-payee");
    expect(pick).toHaveValue("owner");
    await u.selectOptions(pick, "meera");
    await u.click(screen.getByRole("button", { name: /^Save/ }));
    await waitFor(() => expect(called("PATCH", "/portal/products/p1")[0].body.payee_id).toBe("meera"));
    unmount();
    open("inventory", { ...items, "GET /admin/admins": [{ ...OWNER, me: false }, { ...MEERA, me: true }] });
    await u.click((await screen.findAllByTestId("edit-product-p1"))[0]);
    expect(await screen.findByTestId("product-form-payee")).toBeDisabled();
  });
});

describe("money for an order", () => {
  const order = (over) => ({ id: "o1", order_number: "AO-1", status: "Placed", public_status: "Placed", created_at: "2026-12-19T05:30:00Z", payment_status: "awaiting_transfer", payee_id: "owner", payee_name: "Owner",
    customer: { name: "Asha", phone: "98450", email: "", address: "Sample Road" }, items: [], total: 500, timeline: [], ...over });

  test("the admin being paid says when it has arrived", async () => {
    const u = userEvent.setup();
    open("orders&order=o1", { "GET /orders": [order()], "POST /orders/o1/paid": fail("Try again", 500) });
    const box = await screen.findByTestId("order-payment");
    await waitFor(() => expect(box).toHaveTextContent("Waiting for the customer's payment, to you"));
    await u.click(screen.getByTestId("order-mark-paid"));
    await waitFor(() => expect(screen.getByTestId("order-mark-paid")).toBeEnabled());
    server.routes["POST /orders/o1/paid"] = order({ payment_status: "paid" });
    await u.click(screen.getByTestId("order-mark-paid"));
    await waitFor(() => expect(screen.getByTestId("order-payment")).toHaveTextContent("Paid, to you"));
    expect(screen.queryByTestId("order-mark-paid")).toBeNull();
  });

  test("another admin only sees who it's for", async () => {
    open("orders&order=o1", { "GET /orders": [order({ payee_id: "meera", payee_name: "Meera" })] });
    expect(await screen.findByTestId("order-payment")).toHaveTextContent("to Meera");
    expect(screen.queryByTestId("order-mark-paid")).toBeNull();
  });

  test("customers find where to pay again under their orders", async () => {
    const u = userEvent.setup();
    signIn("customer");
    Object.assign(server.routes, { "GET /products": [], "GET /categories": CATS, "GET /my/orders": [{ order_number: "AO-1", created_at: "2026-12-19T05:30:00Z", total: 500, public_status: "Placed", steps: [], items: [],
      pay_to: { method: "bank", account_name: "Meera", account_number: "000011112222", ifsc: "SBIN0001234", bank_name: "Sample Bank" } }] });
    renderAt(<Store />, { route: "/store" });
    await u.click(await screen.findByTestId("nav-account"));
    await u.click(await screen.findByTestId("menu-tab-orders"));
    await u.click(within(await screen.findByTestId("my-order-AO-1")).getByRole("button"));
    expect(await screen.findByTestId("pay-to-AO-1")).toHaveTextContent("Sample Bank");
  });
});
