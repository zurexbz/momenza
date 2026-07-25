import type { PuzzleResult } from "../types";
import type { PuzzleSize } from "./puzzle";

export type DifficultyRecommendation = {
  size: PuzzleSize;
  label: "Easy rhythm" | "Balanced challenge" | "Big brain mode";
  reason: string;
};

export function recommendDifficulty(results: PuzzleResult[]): DifficultyRecommendation {
  if (results.length === 0) {
    return {
      size: 3,
      label: "Balanced challenge",
      reason: "A 3×3 grid is a friendly first read of your puzzle pace.",
    };
  }

  const recent = results.slice(-3);
  const averageSeconds = recent.reduce((sum, result) => sum + result.seconds, 0) / recent.length;
  const averageMistakes = recent.reduce((sum, result) => sum + result.incorrectMoves, 0) / recent.length;
  const hintTotal = recent.reduce((sum, result) => sum + result.hints, 0);

  if (averageSeconds <= 38 && averageMistakes <= 2 && hintTotal === 0) {
    return {
      size: 4,
      label: "Big brain mode",
      reason: "Your recent solves were quick and accurate, so a 4×4 is ready when you are.",
    };
  }

  if (averageSeconds > 95 || averageMistakes >= 7 || hintTotal >= 3) {
    return {
      size: 2,
      label: "Easy rhythm",
      reason: "A relaxed 2×2 keeps the next memory playful without adding pressure.",
    };
  }

  return {
    size: 3,
    label: "Balanced challenge",
    reason: "Your pace fits a 3×3: enough movement to feel rewarding, without slowing the story.",
  };
}
