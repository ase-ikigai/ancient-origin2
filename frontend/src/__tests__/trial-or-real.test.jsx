import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { product, renderAt, signIn } from "@/test-utils/render";
import { ProductCard } from "@/components/site/ProductCard";
import ProductDetail from "@/pages/ProductDetail";

jest.mock("@/lib/api", () => require("@/test-utils/mockApi").apiModule());
const { server, fail, called } = require("@/test-utils/mockApi");

const cards = () => renderAt(<><ProductCard p={product()} /><ProductCard p={product({ id: "p2", name: "Cuff" })} /></>);

test("an admin marks an item beside it in the shop, and a failed save is put back", async () => {
  signIn("admin");
  Object.assign(server.routes, { "GET /portal/real": ["p2"], "PATCH /portal/products/p1": {}, "PATCH /portal/products/p2": fail("Locked") });
  cards();
  const [one, two] = [await screen.findByTestId("mark-p1"), screen.getByTestId("mark-p2")];
  expect(one).toHaveAttribute("aria-checked", "false");
  expect(two).toHaveAttribute("aria-checked", "true");
  await userEvent.click(one);
  expect(one).toHaveAttribute("aria-checked", "true");
  expect(called("PATCH", "/portal/products/p1")[0].body).toEqual({ real: true });
  await userEvent.click(two);
  await waitFor(() => expect(called("PATCH", "/portal/products/p2")).toHaveLength(1));
  await waitFor(() => expect(two).toHaveAttribute("aria-checked", "true"));
});

test("it is on the item's own page too", async () => {
  signIn("admin");
  Object.assign(server.routes, { "GET /portal/real": ["p1"], "GET /products/p1": product(), "GET /products": [] });
  renderAt(<ProductDetail />, { route: "/saree/p1", path: "/saree/:id" });
  expect(await screen.findByTestId("mark-p1")).toHaveAttribute("aria-checked", "true");
});

test.each([["a guest", null], ["a customer", "customer"]])("%s never sees it, nor asks for it", async (_who, role) => {
  if (role) signIn(role);
  server.routes["GET /portal/real"] = ["p1"];
  cards();
  if (role) await waitFor(() => expect(called("GET", "/auth/me")).toHaveLength(1));
  expect(await screen.findByText("Cuff")).toBeInTheDocument();
  expect(screen.queryByText("Trial")).toBeNull();
  expect(called("GET", "/portal/real")).toHaveLength(0);
});

test("nothing is shown while it isn't known", async () => {
  signIn("admin");
  server.routes["GET /portal/real"] = fail("down", 500);
  cards();
  await waitFor(() => expect(called("GET", "/portal/real")).toHaveLength(1));
  expect(screen.queryByText("Trial")).toBeNull();
});
