import { describe, expect, it } from "vitest";
import { deserializeProject, serializeProject } from "../app/lib/storage";
import type { MemoryProject } from "../app/types";

describe("project serialization", () => {
  it("round-trips a project without losing editor or puzzle state", () => {
    const project: MemoryProject = {
      id: "memory-test",
      title: "Test memory",
      createdAt: "2026-07-25T00:00:00.000Z",
      updatedAt: "2026-07-25T00:01:00.000Z",
      settings: { layout: "strip-2x3", filter: "warm", puzzleSize: 3, highContrast: false },
      photos: ["data:image/png;base64,demo"],
      decorations: [{ id: "one", kind: "caption", value: "HELLO", x: 50, y: 20, scale: 1, rotation: 0, color: "#fffdf5" }],
      puzzleResults: [{ size: 3, seconds: 38, incorrectMoves: 1, hints: 0 }],
    };
    expect(deserializeProject(serializeProject(project))).toEqual(project);
  });

  it("rejects malformed local data", () => {
    expect(() => deserializeProject('{"id":"broken"}')).toThrow(/incomplete/i);
  });

  it("migrates legacy layout and 5x5 data while dropping Puzzle Rush Mood", () => {
    const legacy = {
      id: "memory-legacy",
      title: "Legacy memory",
      createdAt: "2026-07-20T00:00:00.000Z",
      updatedAt: "2026-07-20T00:00:00.000Z",
      settings: { layout: "strip", filter: "warm", puzzleMode: "relaxed", puzzleSize: 5, highContrast: false },
      photos: ["data:image/png;base64,legacy"],
      decorations: [],
      puzzleResults: [],
    };
    const migrated = deserializeProject(JSON.stringify(legacy));
    expect(migrated.settings).toEqual({ layout: "strip-1x3", filter: "warm", puzzleSize: 4, highContrast: false });
    expect(serializeProject(migrated)).not.toContain("puzzleMode");
  });
});
