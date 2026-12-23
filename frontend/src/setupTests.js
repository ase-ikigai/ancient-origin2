// Runs before every test file: DOM matchers, browser APIs jsdom lacks, and a clean slate per test.
import "@testing-library/jest-dom";
import { TextDecoder, TextEncoder } from "util";
import { configure } from "@testing-library/react";
import { forget } from "@/lib/shelf";
import { reset } from "@/test-utils/mockApi";

// Whole-page tests click through many steps; under a full parallel run (and on CI machines) they
// need more than the defaults of 1s per lookup and 5s per test, or they fail at random.
configure({ asyncUtilTimeout: 4000 });
jest.setTimeout(20000);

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
  window.scrollTo = () => Promise.resolve(); // as in current Chrome, so an effect that returns it fails here too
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
  forget();
  window.confirm = jest.fn(() => true);
  window.print.mockClear?.();
});
