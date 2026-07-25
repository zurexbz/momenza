import { describe, expect, it } from "vitest";
import { measureHandReadiness, smoothHandReadiness, type HandLandmark } from "../app/lib/gesture";

function hand(scale = 1, offsetX = 0): HandLandmark[] {
  return Array.from({ length: 21 }, (_, index) => ({
    x: 0.5 + offsetX + (((index % 5) - 2) * 0.055 * scale),
    y: 0.52 + ((Math.floor(index / 5) - 2) * 0.075 * scale),
    z: index * 0.001,
    visibility: 0.98,
  }));
}

describe("shared hand readiness", () => {
  it("changes with mocked tracking results instead of remaining fixed at 58%", () => {
    const missing = measureHandReadiness([]);
    const far = measureHandReadiness(hand(0.25));
    const ready = measureHandReadiness(hand(1.6), hand(1.6));
    expect(missing.readiness).toBe(0);
    expect(far.readiness).not.toBe(0.58);
    expect(ready.readiness).toBeGreaterThan(far.readiness);
    expect(ready.guidance).toBe("Great tracking");
  });

  it("smooths live changes and falls quickly when no hand is visible", () => {
    const raised = smoothHandReadiness(0.2, 0.9, true);
    expect(raised).toBeGreaterThan(0.2);
    expect(raised).toBeLessThan(0.9);
    expect(smoothHandReadiness(raised, 0, false)).toBeLessThan(raised);
  });
});
