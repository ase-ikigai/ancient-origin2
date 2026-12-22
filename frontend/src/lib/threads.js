// Customer chat groups everything one person wrote, chats and item requests alike, into one thread.
// Someone signed in is known by their account. A guest is known by the email address they left, or else
// their phone number; one who left neither gets a thread per conversation. A guest is never put in with
// an account, even with the same address: anyone can type anyone's.
const keyOf = ({ user_id, contact, id }) => {
  if (user_id) return `account:${user_id}`;
  if (contact.email) return `email:${contact.email.toLowerCase()}`;
  if (contact.phone) return `phone:${contact.phone.replace(/\D/g, "").slice(-10)}`;
  return `one:${id}`;
};

const fromChat = (c) => ({ ...c, kind: "chat", at: c.updated_at, canReply: true });

const fromRequest = (r) => {
  const replies = (r.replies || []).map((x) => ({ role: "owner", ...x }));
  return {
    ...r, kind: "request", kind_of: r.kind, contact: { email: r.email, phone: r.phone }, waiting: !r.done, unread: false,
    messages: [{ id: `${r.id}-asked`, role: "customer", text: r.message, photos: r.photos, at: r.at }, ...replies],
    at: replies.length ? replies[replies.length - 1].at : r.at,
    canReply: Boolean(r.user_id || r.replies), // a guest's from before replies were shown on the shop can't be
  };
};

const latest = (a, b) => b.at.localeCompare(a.at);

// Those waiting for an answer first, then the most recent. In each thread the newest conversation is first.
export function threads(chats, requests) {
  const all = new Map();
  for (const item of [...chats.map(fromChat), ...requests.map(fromRequest)].sort(latest)) {
    const key = keyOf(item);
    all.set(key, [...(all.get(key) || []), item]);
  }
  const first = (items, pick) => items.map(pick).find(Boolean) || "";
  return [...all].map(([key, items]) => ({
    key, items, at: items[0].at, account: Boolean(items[0].user_id), name: first(items, (i) => i.name),
    contact: { email: first(items, (i) => i.contact.email), phone: first(items, (i) => i.contact.phone) },
    waiting: items.some((i) => i.waiting), unread: items.some((i) => i.unread),
  })).sort((a, b) => b.waiting - a.waiting || latest(a, b));
}
