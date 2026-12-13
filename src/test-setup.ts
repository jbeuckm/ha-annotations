import { afterEach } from "vitest";

// The timeline keeps the charts shown in this browser (local storage, else
// the tab's session); each test is a new visit.
afterEach(() => {
  window.sessionStorage.clear();
  try {
    window.localStorage?.clear();
  } catch {
    // No local storage here.
  }
});
