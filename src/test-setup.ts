import { afterEach } from "vitest";

// The timeline keeps the charts shown in this browser tab's session; each
// test is a new visit.
afterEach(() => window.sessionStorage.clear());
