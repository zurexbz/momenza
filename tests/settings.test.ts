import { describe, expect, it } from "vitest";
import { normalizeSettings, SUPPORTED_PUZZLE_SIZES } from "../app/lib/settings";

describe("Momenza puzzle settings", () => {
  it("exposes only 2x2, 3x3, and 4x4", () => {
    expect(SUPPORTED_PUZZLE_SIZES).toEqual([2, 3, 4]);
  });

  it.each([2, 3, 4] as const)("retains supported size %s", (size) => {
    expect(normalizeSettings({ puzzleSize: size }).puzzleSize).toBe(size);
  });

  it("defaults new and unsupported settings to 2x2", () => {
    expect(normalizeSettings({}).puzzleSize).toBe(2);
    expect(normalizeSettings({ puzzleSize: 9 }).puzzleSize).toBe(2);
  });

  it("migrates 5x5 to 4x4 and ignores the removed mood", () => {
    const settings = normalizeSettings({ puzzleSize: 5, puzzleMode: "challenge" });
    expect(settings.puzzleSize).toBe(4);
    expect(settings).not.toHaveProperty("puzzleMode");
  });
});
