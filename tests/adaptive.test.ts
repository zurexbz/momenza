import { describe, expect, it } from "vitest";
import { recommendDifficulty } from "../app/lib/adaptive";

describe("adaptive difficulty", () => {
  it("starts with a transparent balanced recommendation", () => {
    expect(recommendDifficulty([]).size).toBe(2);
  });

  it("recommends challenge mode only after quick, accurate solves", () => {
    const result = recommendDifficulty([
      { size: 3, seconds: 30, incorrectMoves: 1, hints: 0 },
      { size: 3, seconds: 34, incorrectMoves: 2, hints: 0 },
    ]);
    expect(result.size).toBe(4);
    expect(result.reason).toMatch(/quick and accurate/i);
  });

  it("recommends a relaxed grid after repeated friction", () => {
    expect(recommendDifficulty([{ size: 3, seconds: 122, incorrectMoves: 9, hints: 4 }]).size).toBe(2);
  });
});
