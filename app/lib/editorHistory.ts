import type { Decoration } from "../types";

export type EditorSnapshot = {
  decorations: Decoration[];
  background: string;
  frame: string;
  drawing?: string;
};

export type EditorHistory = {
  past: EditorSnapshot[];
  present: EditorSnapshot;
  future: EditorSnapshot[];
};

function clone(snapshot: EditorSnapshot): EditorSnapshot {
  return {
    ...snapshot,
    decorations: snapshot.decorations.map((item) => ({ ...item })),
  };
}

export function createHistory(initial: EditorSnapshot): EditorHistory {
  return { past: [], present: clone(initial), future: [] };
}

export function commitHistory(history: EditorHistory, next: EditorSnapshot): EditorHistory {
  return {
    past: [...history.past, clone(history.present)].slice(-40),
    present: clone(next),
    future: [],
  };
}

export function undoHistory(history: EditorHistory): EditorHistory {
  const previous = history.past.at(-1);
  if (!previous) return history;
  return {
    past: history.past.slice(0, -1),
    present: clone(previous),
    future: [clone(history.present), ...history.future],
  };
}

export function redoHistory(history: EditorHistory): EditorHistory {
  const next = history.future[0];
  if (!next) return history;
  return {
    past: [...history.past, clone(history.present)],
    present: clone(next),
    future: history.future.slice(1),
  };
}
