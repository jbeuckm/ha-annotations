import { describe, expect, it } from "vitest";
import { chartGeometry } from "./chart";

describe("chartGeometry", () => {
  it("draws a step line and the shaded span", () => {
    const { path, spanX } = chartGeometry(
      [
        [0, 100],
        [50, 110],
      ],
      0,
      100,
      [40, 60],
      100,
      20
    );
    expect(path).toBe("M0 17H50V3H100");
    expect(spanX).toEqual([40, 60]);
  });

  it("keeps a visible span for an instant event and handles no data", () => {
    const { path, spanX } = chartGeometry([], 0, 100, [50, 50], 100, 20);
    expect(path).toBe("");
    expect(spanX).toEqual([50, 52]);
  });

  it("draws a flat line in the middle when the value never changes", () => {
    const { path } = chartGeometry([[-10, 5]], 0, 100, [40, 60], 100, 20);
    expect(path).toBe("M0 10H100");
  });
});
