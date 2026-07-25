export type Stage =
  | "landing"
  | "permission"
  | "calibration"
  | "setup"
  | "camera"
  | "puzzle"
  | "editor"
  | "export"
  | "archive"
  | "together";

export type LayoutChoice = "strip-1x3" | "strip-2x3" | "square-2x2";
export type FilterChoice = "normal" | "warm" | "mono" | "contrast";
export type PuzzleSize = 2 | 3 | 4;

export type ProjectSettings = {
  layout: LayoutChoice;
  filter: FilterChoice;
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
