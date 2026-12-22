import { useState } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { HighlightPicker, IDEAS, MOST_HIGHLIGHTS, VideoPicker } from "@/components/admin/ShowOff";

jest.mock("@/lib/api", () => require("@/test-utils/mockApi").apiModule());
const { server, fail, called } = require("@/test-utils/mockApi");

describe("an item's video", () => {
  function Item({ busy }) {
    const [src, setSrc] = useState("");
    return <VideoPicker src={src} onChange={setSrc} onBusy={busy} />;
  }
  const film = new File(["x"], "loom.mp4", { type: "video/mp4" });

  test("is uploaded, shown, changed and removed", async () => {
    const user = userEvent.setup();
    const busy = jest.fn();
    server.routes["POST /upload"] = { url: "/api/uploads/v.mp4" };
    render(<Item busy={busy} />);
    const picker = jest.spyOn(HTMLInputElement.prototype, "click").mockImplementation(() => {});
    fireEvent.click(screen.getByRole("button", { name: "Add a video" }));
    expect(picker).toHaveBeenCalled();
    picker.mockRestore();
    await user.upload(screen.getByTestId("video-input"), film);
    expect((await screen.findByTestId("video-preview")).getAttribute("src")).toMatch(/v\.mp4$/);
    expect(busy.mock.calls).toEqual([[true], [false]]);
    expect(screen.getByRole("button", { name: "Change the video" })).toBeEnabled();
    await user.click(screen.getByTestId("video-remove"));
    expect(screen.queryByTestId("video-preview")).toBeNull();
  });

  test("says why when it can't be used, and does nothing when none is chosen", async () => {
    const said = jest.spyOn(toast, "error");
    server.routes["POST /upload"] = fail("File too large. Max 15 MB.", 400);
    render(<Item busy={() => {}} />);
    fireEvent.change(screen.getByTestId("video-input"), { target: { files: [] } });
    expect(called("POST", "/upload")).toHaveLength(0);
    await userEvent.upload(screen.getByTestId("video-input"), film);
    await waitFor(() => expect(said).toHaveBeenCalledWith("loom.mp4: File too large. Max 15 MB."));
    expect(screen.queryByTestId("video-preview")).toBeNull();
  });
});

describe("an item's messages", () => {
  function Item({ start = [] }) {
    const [value, setValue] = useState(start);
    return <><HighlightPicker value={value} onChange={setValue} /><output data-testid="value">{value.join("|")}</output></>;
  }
  const value = () => screen.getByTestId("value").textContent;

  test("are ticked from ready-made ones or written by the owner, never twice", async () => {
    const user = userEvent.setup();
    render(<Item />);
    await user.click(screen.getByRole("button", { name: "Plastic free" }));
    expect(screen.getByRole("button", { name: "Plastic free" })).toHaveAttribute("aria-pressed", "true");
    await user.type(screen.getByTestId("highlight-own"), "  From   Jaipur {Enter}");
    await user.type(screen.getByTestId("highlight-own"), "plastic FREE");
    await user.click(screen.getByTestId("highlight-add"));
    expect(value()).toBe("Plastic free|From Jaipur");
    await user.click(screen.getByRole("button", { name: "From Jaipur" }));
    await user.click(screen.getByRole("button", { name: "Plastic free" }));
    expect(value()).toBe("");
  });

  test("stop at the most an item can have, but can still be taken off", () => {
    render(<Item start={IDEAS.slice(0, MOST_HIGHLIGHTS)} />);
    expect(screen.getByRole("button", { name: IDEAS[MOST_HIGHLIGHTS] })).toBeDisabled();
    expect(screen.getByTestId("highlight-own")).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: IDEAS[0] }));
    expect(screen.getByRole("button", { name: IDEAS[MOST_HIGHLIGHTS] })).toBeEnabled();
  });
});
