// A programmable stand-in for the axios instance in lib/api. Each test sets the answers it
// needs on `server.routes` ("GET /products": data | (req) => data | fail(...)) and can read
// back every request from `server.calls`. Anything unanswered rejects like a 404 would.
export const server = { routes: {}, calls: [] };

export const fail = (detail, status = 400) => ({ __fail: true, detail, status });
export const offline = () => ({ __fail: true, offline: true });

export function reset() {
  server.routes = {};
  server.calls = [];
}

function find(key) {
  if (key in server.routes) return server.routes[key];
  const hit = Object.keys(server.routes).find((k) => k.includes("*") && new RegExp(`^${k.split("*").map((s) => s.replace(/[.?+^$()[\]{}|\\]/g, "\\$&")).join("[^?]+")}$`).test(key));
  return hit ? server.routes[hit] : undefined;
}

function handle(method, url, body, config) {
  const req = { method, url, body, params: config?.params || {}, headers: config?.headers };
  server.calls.push(req);
  let answer = find(`${method} ${url}`);
  if (typeof answer === "function") answer = answer(req);
  return Promise.resolve(answer).then((a) => {
    if (a === undefined) return Promise.reject(Object.assign(new Error(`Not mocked: ${method} ${url}`), { response: { status: 404, data: { detail: "Not found" } } }));
    if (a && a.__fail) {
      if (a.offline) return Promise.reject(Object.assign(new Error("Network Error"), { request: {} }));
      return Promise.reject(Object.assign(new Error("Request failed"), { response: { status: a.status, data: { detail: a.detail } } }));
    }
    return { data: a };
  });
}

export const mockApiInstance = {
  get: (url, config) => handle("GET", url, undefined, config),
  delete: (url, config) => handle("DELETE", url, undefined, config),
  post: (url, body, config) => handle("POST", url, body, config),
  put: (url, body, config) => handle("PUT", url, body, config),
  patch: (url, body, config) => handle("PATCH", url, body, config),
};

// For jest.mock("@/lib/api", () => require("@/test-utils/mockApi").apiModule())
export const apiModule = () => ({ ...jest.requireActual("@/lib/api"), api: mockApiInstance });

export const called = (method, url) => server.calls.filter((c) => c.method === method && c.url === url);
