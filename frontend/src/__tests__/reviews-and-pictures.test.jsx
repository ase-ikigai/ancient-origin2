import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { AfterSignIn, CATS, product, renderAt, signIn } from "@/test-utils/render";
import { Reviews, SAMPLES, WriteReview } from "@/components/site/Reviews";
import { CategoryPicture } from "@/components/admin/CategoryPicture";
import { CategoryEditor } from "@/components/admin/CategoryEditor";

jest.mock("@/lib/api", () => require("@/test-utils/mockApi").apiModule());
jest.mock("sonner", () => ({ toast: { success: jest.fn(), error: jest.fn() } }));
const { server, fail, called } = require("@/test-utils/mockApi");

const review = (n, over = {}) => ({ id: `r${n}`, name: "Meera", stars: 4, text: `Review ${n}`, at: "2026-12-20T10:00:00Z", product_id: "p1", product_name: "Neel Floral Vase", ...over });
beforeEach(() => jest.clearAllMocks());

describe("what customers say", () => {
  test("shoppers never see a sample: with no reviews there is no section", async () => {
    server.routes["GET /reviews"] = [];
    renderAt(<Reviews />);
    await waitFor(() => expect(called("GET", "/reviews")).toHaveLength(1));
    expect(screen.queryByTestId("reviews")).toBeNull();
    SAMPLES.forEach((s) => expect(screen.queryByText(s.text)).toBeNull());
  });

  test("an admin sees samples, marked as samples, until there is a real one", async () => {
    signIn("admin");
    server.routes["GET /reviews"] = [];
    renderAt(<AfterSignIn><Reviews /></AfterSignIn>);
    expect(await screen.findByTestId("reviews-sample")).toHaveTextContent("Only admins see this");
    expect(screen.getAllByText("Sample customer")).toHaveLength(3);
    expect(screen.queryByTestId("reviews-average")).toBeNull();
    expect(screen.queryByText("Remove")).toBeNull();
  });

  test("real ones show their average and item, six at first", async () => {
    server.routes["GET /reviews"] = [review(1, { stars: 5 }), ...[2, 3, 4, 5, 6, 7].map((n) => review(n))];
    renderAt(<Reviews />);
    expect(await screen.findByTestId("reviews-average")).toHaveTextContent("4.1 out of 5, from 7 reviews");
    expect(screen.getByRole("img", { name: "5 out of 5 stars" })).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Neel Floral Vase" })[0]).toHaveAttribute("href", "/saree/p1");
    expect(screen.queryByText("Review 7")).toBeNull();
    await userEvent.click(screen.getByTestId("reviews-all"));
    expect(screen.getByText("Review 7")).toBeInTheDocument();
  });

  test("an item's page with none yet invites the first, honestly", async () => {
    server.routes["GET /reviews"] = [];
    renderAt(<Reviews product="p1" />);
    expect(await screen.findByTestId("reviews-empty")).toHaveTextContent("comes from a customer it was delivered to");
    SAMPLES.forEach((s) => expect(screen.queryByText(s.text)).toBeNull());
  });

  test("the home page with no reviews stays empty for shoppers", async () => {
    server.routes["GET /reviews"] = [];
    renderAt(<Reviews />);
    await waitFor(() => expect(called("GET", "/reviews")).toHaveLength(1));
    expect(screen.queryByTestId("reviews")).toBeNull();
  });

  test("an item's page asks for its own, and doesn't name it again", async () => {
    server.routes["GET /reviews"] = [review(1)];
    renderAt(<Reviews product="p1" />);
    expect(await screen.findByTestId("reviews-average")).toHaveTextContent("from 1 review");
    expect(called("GET", "/reviews")[0].params).toEqual({ product: "p1" });
    expect(screen.queryByText("Neel Floral Vase")).toBeNull();
  });

  test("an admin can take one down, after being asked", async () => {
    signIn("admin");
    server.routes["GET /reviews"] = [review(1), review(2)];
    server.routes["DELETE /admin/reviews/r1"] = fail("Not now", 500);
    const ask = jest.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValue(true);
    renderAt(<AfterSignIn><Reviews /></AfterSignIn>);
    const button = await screen.findByTestId("review-remove-r1");
    await userEvent.click(button);
    expect(called("DELETE", "/admin/reviews/r1")).toHaveLength(0);
    await userEvent.click(button);
    expect(toast.error).toHaveBeenCalledWith("Not now");
    server.routes["DELETE /admin/reviews/r1"] = { ok: true };
    await userEvent.click(button);
    await waitFor(() => expect(screen.queryByText("Review 1")).toBeNull());
    expect(screen.getByText("Review 2")).toBeInTheDocument();
    ask.mockRestore();
  });

  test("a delivered item is reviewed with stars and words", async () => {
    const u = userEvent.setup();
    server.routes["POST /my/orders/AO-1/reviews"] = fail("Try again", 500);
    renderAt(<WriteReview order="AO-1" item={{ product_id: "p1", name: "Neel Vase" }} />);
    await u.click(screen.getByTestId("review-AO-1-p1"));
    const send = screen.getByTestId("review-send-AO-1-p1");
    await u.type(screen.getByLabelText("Your review"), "Lovely glaze");
    expect(send).toBeDisabled();
    await u.click(screen.getByLabelText("4 stars"));
    await u.click(send);
    expect(await screen.findByRole("alert")).toHaveTextContent("Try again");
    server.routes["POST /my/orders/AO-1/reviews"] = {};
    await u.click(send);
    expect(await screen.findByTestId("reviewed-AO-1-p1")).toHaveTextContent("Thank you for reviewing Neel Vase");
    expect(called("POST", "/my/orders/AO-1/reviews")[1].body).toEqual({ product_id: "p1", stars: 4, text: "Lovely glaze" });
  });

  test("one already reviewed says so", () => {
    renderAt(<WriteReview order="AO-1" item={{ product_id: "p1", name: "Neel Vase" }} done />);
    expect(screen.getByTestId("reviewed-AO-1-p1")).toBeInTheDocument();
  });
});

describe("a category's picture in the workspace", () => {
  const VASE = product();

  test("is saved from an item's photo, and shows in the editor", async () => {
    server.routes["GET /categories"] = CATS;
    server.routes["PATCH /admin/categories/pottery"] = {};
    renderAt(<CategoryEditor products={[VASE]} selected="pottery" />);
    const box = await screen.findByTestId("cat-picture");
    expect(within(box).getByTestId("cat-picture-now")).toHaveAttribute("src", "/demo/neel-floral-vase.jpg");
    server.routes["GET /categories"] = CATS.map((c) => (c.id === "pottery" ? { ...c, image_url: VASE.image_url } : c));
    await userEvent.click(within(box).getByTestId("cat-picture-item-1"));
    expect(called("PATCH", "/admin/categories/pottery")[0].body).toEqual({ image_url: VASE.image_url });
    await userEvent.click(await screen.findByText("Use the original"));
    expect(called("PATCH", "/admin/categories/pottery")[1].body).toEqual({ image_url: "" });
    expect(toast.success).toHaveBeenLastCalledWith("Picture taken off");
  });

  test("is uploaded, and says so when it can't be", async () => {
    const save = jest.fn();
    server.routes["GET /categories"] = CATS;
    renderAt(<CategoryPicture n={{ id: "bare", name: "Kites", image_url: "/api/uploads/old.jpg" }} products={[]} save={save} />);
    expect(screen.getByText("Take it off")).toBeInTheDocument();
    const input = screen.getByTestId("cat-picture-file");
    const pressed = jest.spyOn(input, "click").mockImplementation(() => {});
    await userEvent.click(screen.getByTestId("cat-picture-upload"));
    expect(pressed).toHaveBeenCalled();
    pressed.mockRestore();
    const photo = new File(["x"], "kite.jpg", { type: "image/jpeg" });
    server.routes["POST /upload"] = fail("That file is empty.");
    await userEvent.upload(input, photo);
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("That file is empty."));
    expect(save).not.toHaveBeenCalled();
    server.routes["POST /upload"] = { url: "/api/uploads/new.jpg" };
    await userEvent.upload(input, photo);
    await waitFor(() => expect(save).toHaveBeenCalledWith("/api/uploads/new.jpg"));
  });

  test("one with none says so", () => {
    renderAt(<CategoryPicture n={{ id: "bare", name: "Kites" }} products={[]} save={() => {}} />);
    expect(screen.getByText("No picture")).toBeInTheDocument();
  });
});
