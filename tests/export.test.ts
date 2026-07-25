import { describe, expect, it } from "vitest";
import { canvasFilterFor, orderedPhotosForExport } from "../app/lib/export";

describe("Momenza export inputs", () => {
  it("preserves the canonical reordered photo sequence", () => {
    expect(orderedPhotosForExport(["frame-2", "frame-3", "frame-1"])).toEqual(["frame-2", "frame-3", "frame-1"]);
  });

  it("maps every Vibe Lab choice to a canvas export filter", () => {
    expect(canvasFilterFor("normal")).toBe("none");
    expect(canvasFilterFor("warm")).toContain("sepia");
    expect(canvasFilterFor("mono")).toContain("grayscale");
    expect(canvasFilterFor("contrast")).toContain("contrast");
  });
});
