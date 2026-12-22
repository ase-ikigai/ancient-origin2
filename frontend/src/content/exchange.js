import { TERMS, TERMS_UPDATED } from "@/content/terms";

// What the owner's terms say about cancelling, returning and exchanging, word for word, so the two
// pages can never disagree. When the owner writes a policy of their own, it goes here instead.
const lines = TERMS.split("\n");
const under = (heading) => {
  const from = lines.indexOf(`### ${heading}`) + 1;
  const to = lines.findIndex((l, i) => i >= from && l.startsWith("#"));
  return lines.slice(from, to).join("\n").replaceAll("](#", "](/terms#");
};

export const EXCHANGE_UPDATED = TERMS_UPDATED;
export const EXCHANGE = `# Returns, exchanges and refunds
${under("Returns, Exchanges and Refunds")}
# How to ask for an exchange
Email [support@theancientorigins.com](mailto:support@theancientorigins.com) with your order number, what is wrong and, if you can, photographs of the product.
Read the full [Terms and conditions](/terms).`;
