import { describe, expect, it } from "vitest";
import { commitHistory, createHistory, redoHistory, undoHistory } from "../app/lib/editorHistory";

describe("editor history", () => {
  it("undoes and redoes a decoration change", () => {
    const initial = { decorations: [], background: "#fffdf5", frame: "#111111" };
    const changed = { ...initial, decorations: [{ id: "star", kind: "sticker" as const, value: "★", x: 50, y: 50, scale: 1, rotation: 0, color: "#ffd84d" }] };
    const committed = commitHistory(createHistory(initial), changed);
    expect(undoHistory(committed).present.decorations).toHaveLength(0);
    expect(redoHistory(undoHistory(committed)).present.decorations[0].value).toBe("★");
  });

  it("clears redo state after a new branch", () => {
    const initial = createHistory({ decorations: [], background: "#fffdf5", frame: "#111111" });
    const first = commitHistory(initial, { ...initial.present, background: "#ffd84d" });
    const undone = undoHistory(first);
    const branched = commitHistory(undone, { ...undone.present, frame: "#4d96ff" });
    expect(branched.future).toHaveLength(0);
  });
});
