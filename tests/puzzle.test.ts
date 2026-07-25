import { describe, expect, it } from "vitest";
import { generateSolvablePuzzle, isSolved, moveTile, solvedTiles, type PuzzleSize } from "../app/lib/puzzle";

function solvable(tiles: number[], size: PuzzleSize) {
  const values = tiles.filter(Boolean);
  let inversions = 0;
  for (let left = 0; left < values.length; left += 1) {
    for (let right = left + 1; right < values.length; right += 1) {
      if (values[left] > values[right]) inversions += 1;
    }
  }
  if (size % 2 === 1) return inversions % 2 === 0;
  const blankRowFromBottom = size - Math.floor(tiles.indexOf(0) / size);
  return blankRowFromBottom % 2 === 0 ? inversions % 2 === 1 : inversions % 2 === 0;
}

describe("sliding puzzle", () => {
  it.each([2, 3, 4] as PuzzleSize[])("generates a reachable %sx%s board", (size) => {
    let seed = 17;
    const board = generateSolvablePuzzle(size, 140, () => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    });
    expect([...board].sort((a, b) => a - b)).toEqual(Array.from({ length: size * size }, (_, index) => index));
    expect(solvable(board, size)).toBe(true);
    expect(isSolved(board)).toBe(false);
  });

  it("allows only a tile adjacent to the empty space", () => {
    const board = solvedTiles(3);
    expect(moveTile(board, 7, 3)).not.toBe(board);
    expect(moveTile(board, 0, 3)).toBe(board);
  });
});
