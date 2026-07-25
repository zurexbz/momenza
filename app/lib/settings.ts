import type { FilterChoice, LayoutChoice, ProjectSettings, PuzzleMode, PuzzleSize } from "../types";

export const SUPPORTED_PUZZLE_SIZES: readonly PuzzleSize[] = [3, 4, 5];

export const DEFAULT_SETTINGS: ProjectSettings = {
  layout: "strip",
  filter: "normal",
  puzzleMode: "standard",
  puzzleSize: 3,
  highContrast: false,
};

const LAYOUTS: readonly LayoutChoice[] = ["strip", "grid"];
const FILTERS: readonly FilterChoice[] = ["normal", "warm", "mono", "contrast"];
const MODES: readonly PuzzleMode[] = ["relaxed", "standard", "challenge"];

export function normalizeSettings(value: unknown): ProjectSettings {
  const candidate = value && typeof value === "object" ? value as Partial<ProjectSettings> & { puzzleSize?: number } : {};
  const legacySize = candidate.puzzleMode === "challenge" ? 4 : 3;
  return {
    layout: LAYOUTS.includes(candidate.layout as LayoutChoice) ? candidate.layout as LayoutChoice : DEFAULT_SETTINGS.layout,
    filter: FILTERS.includes(candidate.filter as FilterChoice) ? candidate.filter as FilterChoice : DEFAULT_SETTINGS.filter,
    puzzleMode: MODES.includes(candidate.puzzleMode as PuzzleMode) ? candidate.puzzleMode as PuzzleMode : DEFAULT_SETTINGS.puzzleMode,
    puzzleSize: SUPPORTED_PUZZLE_SIZES.includes(candidate.puzzleSize as PuzzleSize) ? candidate.puzzleSize as PuzzleSize : legacySize,
    highContrast: candidate.highContrast === true,
  };
}
