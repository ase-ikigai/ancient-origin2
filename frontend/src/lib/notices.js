// What this browser remembers of a shopper's questions, so that someone without an account can be shown
// the replies too: the id of their chat, and those of their requests.
export const CHAT_KEY = "ao_chat";
const REQUESTS_KEY = "ao_requests";
const MOST = 50;

const requestIds = () => {
  try {
    const ids = JSON.parse(localStorage.getItem(REQUESTS_KEY));
    return Array.isArray(ids) ? ids : [];
  } catch {
    return [];
  }
};
export const rememberRequest = (id) => localStorage.setItem(REQUESTS_KEY, JSON.stringify([...requestIds(), id].slice(-MOST)));
export const asked = () => ({ chat_ids: [localStorage.getItem(CHAT_KEY)].filter(Boolean), request_ids: requestIds() });

// Someone else may use this browser next, so signing in or out leaves nothing of what was asked before.
// `turn` moves on each time, so an answer that was on its way to the last person is dropped.
export const FORGET = "ao-forget";
export const turn = { now: 0 };
export function forget() {
  turn.now += 1;
  localStorage.removeItem(CHAT_KEY);
  localStorage.removeItem(REQUESTS_KEY);
  window.dispatchEvent(new CustomEvent(FORGET));
}
// Sent once the chat of whoever just signed in is known
export const RESUME = "ao-chat-resume";

// Sent on the window: look for replies again, and open the notification box
export const LOOK = "ao-notices";
export const OPEN = "ao-notices-open";
