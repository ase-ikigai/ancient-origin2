import { BACKEND } from "@/lib/api";

// Streams SSE from a POST endpoint; calls onText for each chunk.
export async function streamPost(path, body, onText) {
  const token = localStorage.getItem("ao_token");
  const res = await fetch(`${BACKEND}/api${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const d = await res.json().catch(() => ({}));
    throw new Error(typeof d.detail === "string" ? d.detail : "Request failed");
  }
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const parts = buf.split("\n\n");
    buf = parts.pop();
    for (const p of parts) {
      const line = p.replace(/^data: /, "");
      if (line === "[DONE]") return;
      const j = JSON.parse(line);
      if (j.error) throw new Error(j.error);
      if (j.t) onText(j.t);
    }
  }
}
