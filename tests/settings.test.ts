import { describe, expect, it } from "vitest";
import { normalizeSettings, SUPPORTED_PUZZLE_SIZES } from "../app/lib/settings";

describe("Momenza puzzle settings", () => {
  it("exposes only 3x3, 4x4, and 5x5", () => {
    expect(SUPPORTED_PUZZLE_SIZES).toEqual([3, 4, 5]);
  });

  it.each([3, 4, 5] as const)("retains supported size %s", (size) => {
    expect(normalizeSettings({ puzzleSize: size }).puzzleSize).toBe(size);
  });

  it("normalizes unsupported sizes to 3x3", () => {
    expect(normalizeSettings({ puzzleSize: 2, puzzleMode: "relaxed" }).puzzleSize).toBe(3);
  });
});
