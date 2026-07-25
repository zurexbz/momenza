import type { PuzzleSize } from "../types";

export type { PuzzleSize };

export function solvedTiles(size: PuzzleSize): number[] {
  return Array.from({ length: size * size }, (_, index) => (index + 1) % (size * size));
}

export function isSolved(tiles: number[]): boolean {
  return tiles.every((tile, index) => tile === (index + 1) % tiles.length);
}

export function canMove(tiles: number[], index: number, size: PuzzleSize): boolean {
  const empty = tiles.indexOf(0);
  const row = Math.floor(index / size);
  const column = index % size;
  const emptyRow = Math.floor(empty / size);
  const emptyColumn = empty % size;
  return Math.abs(row - emptyRow) + Math.abs(column - emptyColumn) === 1;
}

export function moveTile(tiles: number[], index: number, size: PuzzleSize): number[] {
  if (!canMove(tiles, index, size)) return tiles;
  const empty = tiles.indexOf(0);
  const next = [...tiles];
  [next[index], next[empty]] = [next[empty], next[index]];
  return next;
}

// A shuffled state created through legal moves is always reachable and solvable.
export function generateSolvablePuzzle(
  size: PuzzleSize,
  moves = size * size * 14,
  random: () => number = Math.random,
): number[] {
  let tiles = solvedTiles(size);
  let previousEmpty = -1;

  for (let turn = 0; turn < moves; turn += 1) {
    const empty = tiles.indexOf(0);
    const candidates = tiles
      .map((_, index) => index)
      .filter((index) => canMove(tiles, index, size) && index !== previousEmpty);
    const choice = candidates[Math.floor(random() * candidates.length)] ?? candidates[0];
    previousEmpty = empty;
    tiles = moveTile(tiles, choice, size);
  }

  if (isSolved(tiles)) {
    const movable = tiles.findIndex((_, index) => canMove(tiles, index, size));
    tiles = moveTile(tiles, movable, size);
  }
  return tiles;
}

export function correctTileForHint(tiles: number[], size: PuzzleSize): number | null {
  const empty = tiles.indexOf(0);
  const expectedAtEmpty = (empty + 1) % tiles.length;
  const expectedIndex = tiles.indexOf(expectedAtEmpty);
  return canMove(tiles, expectedIndex, size) ? expectedIndex : null;
}
