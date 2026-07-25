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
      settings: { layout: "strip", filter: "warm", puzzleMode: "standard", puzzleSize: 3, highContrast: false },
      photos: ["data:image/png;base64,demo"],
      decorations: [{ id: "one", kind: "caption", value: "HELLO", x: 50, y: 20, scale: 1, rotation: 0, color: "#fffdf5" }],
      puzzleResults: [{ size: 3, seconds: 38, incorrectMoves: 1, hints: 0 }],
    };
    expect(deserializeProject(serializeProject(project))).toEqual(project);
  });

  it("rejects malformed local data", () => {
    expect(() => deserializeProject('{"id":"broken"}')).toThrow(/incomplete/i);
  });

  it("migrates a legacy 2x2 session to the safe 3x3 default", () => {
    const legacy = {
      id: "memory-legacy",
      title: "Legacy memory",
      createdAt: "2026-07-20T00:00:00.000Z",
      updatedAt: "2026-07-20T00:00:00.000Z",
      settings: { layout: "strip", filter: "warm", puzzleMode: "relaxed", puzzleSize: 2, highContrast: false },
      photos: ["data:image/png;base64,legacy"],
      decorations: [],
      puzzleResults: [],
    };
    expect(deserializeProject(JSON.stringify(legacy)).settings.puzzleSize).toBe(3);
  });
});
