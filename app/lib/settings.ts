import type { FilterChoice, ProjectSettings, PuzzleSize } from "../types";
import { normalizeLayout } from "./layouts";

export const SUPPORTED_PUZZLE_SIZES: readonly PuzzleSize[] = [2, 3, 4];

export const DEFAULT_SETTINGS: ProjectSettings = {
  layout: "strip-1x3",
  filter: "normal",
  puzzleSize: 2,
  highContrast: false,
};

const FILTERS: readonly FilterChoice[] = ["normal", "warm", "mono", "contrast"];

export function normalizeSettings(value: unknown): ProjectSettings {
  const candidate = value && typeof value === "object" ? value as { layout?: unknown; filter?: unknown; puzzleSize?: unknown; highContrast?: unknown } : {};
  const normalizedSize = candidate.puzzleSize === 5
    ? 4
    : typeof candidate.puzzleSize === "number" && SUPPORTED_PUZZLE_SIZES.includes(candidate.puzzleSize as PuzzleSize)
      ? candidate.puzzleSize as PuzzleSize
      : DEFAULT_SETTINGS.puzzleSize;
  return {
    layout: normalizeLayout(candidate.layout),
    filter: FILTERS.includes(candidate.filter as FilterChoice) ? candidate.filter as FilterChoice : DEFAULT_SETTINGS.filter,
    puzzleSize: normalizedSize,
    highContrast: candidate.highContrast === true,
  };
}
