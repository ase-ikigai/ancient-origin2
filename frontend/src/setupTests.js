// Runs before every test file: DOM matchers, browser APIs jsdom lacks, and a clean slate per test.
import "@testing-library/jest-dom";
import { TextDecoder, TextEncoder } from "util";
import { reset } from "@/test-utils/mockApi";

// react-router 7 needs these and jsdom does not provide them
Object.assign(global, { TextEncoder, TextDecoder });

const noop = () => {};
class Observer {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() { return []; }
}

beforeAll(() => {
  window.matchMedia = window.matchMedia || ((q) => ({ matches: false, media: q, addListener: noop, removeListener: noop, addEventListener: noop, removeEventListener: noop, onchange: null, dispatchEvent: () => false }));
  window.IntersectionObserver = Observer;
  window.ResizeObserver = Observer;
  window.scrollTo = noop;
  Element.prototype.scrollIntoView = noop;
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.setPointerCapture = noop;
  Element.prototype.releasePointerCapture = noop;
  window.HTMLElement.prototype.scrollIntoView = noop;
  URL.createObjectURL = () => "blob:report";
  URL.revokeObjectURL = noop;
  window.print = jest.fn();
});

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  reset();
  window.confirm = jest.fn(() => true);
  window.print.mockClear?.();
});
