import type { LayoutChoice } from "../types";

export type LayoutDefinition = {
  id: LayoutChoice;
  title: string;
  description: string;
  columns: number;
  rows: number;
  photoCount: number;
};

export const LAYOUTS: readonly LayoutDefinition[] = [
  {
    id: "strip-1x3",
    title: "Portrait Strip",
    description: "One column · three rows · 3 photos",
    columns: 1,
    rows: 3,
    photoCount: 3,
  },
  {
    id: "strip-2x3",
    title: "Portrait Grid Strip",
    description: "Two columns · three rows · 6 photos",
    columns: 2,
    rows: 3,
    photoCount: 6,
  },
  {
    id: "square-2x2",
    title: "Square Grid",
    description: "Two columns · two rows · 4 photos",
    columns: 2,
    rows: 2,
    photoCount: 4,
  },
] as const;

export function getLayout(layout: LayoutChoice): LayoutDefinition {
  return LAYOUTS.find((candidate) => candidate.id === layout) ?? LAYOUTS[0];
}

export function photoCountForLayout(layout: LayoutChoice): number {
  return getLayout(layout).photoCount;
}

export function normalizeLayout(value: unknown): LayoutChoice {
  if (value === "strip") return "strip-1x3";
  if (value === "grid") return "square-2x2";
  return LAYOUTS.some((layout) => layout.id === value) ? value as LayoutChoice : "strip-1x3";
}
