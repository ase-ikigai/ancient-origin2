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

// Sent on the window: look for replies again, and open the notification box
export const LOOK = "ao-notices";
export const OPEN = "ao-notices-open";
