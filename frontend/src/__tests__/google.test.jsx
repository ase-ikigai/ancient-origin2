// GoogleButton reads its client id when the module loads, so this file sets it before requiring.
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

jest.mock("@/lib/api", () => require("@/test-utils/mockApi").apiModule());
process.env.REACT_APP_GOOGLE_CLIENT_ID = "cid";
const { server } = require("@/test-utils/mockApi");
const { renderAt, USERS } = require("@/test-utils/render");
const AuthPage = require("@/pages/AuthPage").default;
const { GoogleButton } = require("@/components/site/GoogleButton");

const loc = () => screen.getByTestId("location").textContent;

function withGoogle(response) {
  window.google = { accounts: { oauth2: { initTokenClient: (cfg) => ({ requestAccessToken: () => (response === "error" ? cfg.error_callback() : cfg.callback(response)) }) } } };
}
afterEach(() => { delete window.google; });

test.each([
  [{ access_token: "g" }, "/account?next=/checkout", "/checkout"],
  [{ access_token: "g" }, "/account", "/store"],
  [{}, "/account", "/account"],
  ["error", "/account", "/account"],
])("Google answer %j from %s leads to %s", async (resp, from, to) => {
  withGoogle(resp);
  server.routes["POST /auth/google"] = { token: "t", user: USERS.customer, created: true };
  renderAt(<AuthPage />, { route: from });
  await userEvent.click(screen.getByTestId("google-button"));
  await waitFor(() => expect(loc().split("?")[0]).toBe(to));
  expect(screen.getByTestId("google-button")).not.toBeDisabled();
});

test("loads Google's script, and reports when it can't", async () => {
  const onToken = jest.fn();
  render(<GoogleButton onToken={onToken} />);
  fireEvent.click(screen.getByTestId("google-button"));
  expect(screen.getByTestId("google-button")).toHaveTextContent("Connecting to Google");
  await act(async () => document.querySelector('script[src*="accounts.google.com"]').onerror());
  expect(screen.getByTestId("google-button")).toHaveTextContent("Google");
  fireEvent.click(screen.getByTestId("google-button"));
  withGoogle({ access_token: "z" });
  await act(async () => document.querySelectorAll('script[src*="accounts.google.com"]')[1].onload());
  expect(onToken).toHaveBeenCalledWith("z");
});
