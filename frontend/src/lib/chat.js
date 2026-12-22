// Opens the chat from anywhere on the shop, with something already written if given
export const openChat = (text = "") => window.dispatchEvent(new CustomEvent("ao-chat", { detail: text }));
