export type Stage =
  | "landing"
  | "permission"
  | "calibration"
  | "setup"
  | "camera"
  | "puzzle"
  | "editor"
  | "export"
  | "archive";

export type LayoutChoice = "strip" | "grid";
export type FilterChoice = "normal" | "warm" | "mono" | "contrast";
export type PuzzleMode = "relaxed" | "standard" | "challenge";
export type PuzzleSize = 3 | 4 | 5;

export type ProjectSettings = {
  layout: LayoutChoice;
  filter: FilterChoice;
  puzzleMode: PuzzleMode;
  puzzleSize: PuzzleSize;
  highContrast: boolean;
};

export type PuzzleResult = {
  size: PuzzleSize;
  seconds: number;
  incorrectMoves: number;
  hints: number;
};

export type DecorationKind = "caption" | "date" | "mood" | "sticker" | "shape";

export type Decoration = {
  id: string;
  kind: DecorationKind;
  value: string;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  color: string;
};

export type MemoryProject = {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  settings: ProjectSettings;
  photos: string[];
  decorations: Decoration[];
  drawing?: string;
  background?: string;
  frame?: string;
  puzzleResults: PuzzleResult[];
};
