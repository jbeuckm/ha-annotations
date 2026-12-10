import { describe, expect, it } from "vitest";
import { mergeLabels } from "./labels";

describe("mergeLabels", () => {
  it("puts own labels first, then newest Data Points tags, without duplicates", () => {
    expect(
      mergeLabels(
        ["dishwasher", " laundry "],
        [
          {
            id: "1",
            timestamp: "2026-01-01T00:00:00Z",
            tags: ["Laundry", "old"],
          },
          { id: "2", timestamp: "2026-01-10T00:00:00Z", tags: ["dryer"] },
          { id: "3", timestamp: "2026-01-05T00:00:00Z" },
        ]
      )
    ).toEqual(["dishwasher", "laundry", "dryer", "old"]);
  });

  it("limits the list", () => {
    expect(mergeLabels(["a", "b", "c"], [], 2)).toEqual(["a", "b"]);
  });
});
