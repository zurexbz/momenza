import { describe, expect, it } from "vitest";
import { LAYOUTS, getLayout, normalizeLayout, photoCountForLayout } from "../app/lib/layouts";

describe("Momenza layouts", () => {
  it("offers exactly the three supported layouts", () => {
    expect(LAYOUTS.map((layout) => layout.id)).toEqual(["strip-1x3", "strip-2x3", "square-2x2"]);
  });

  it("keeps the six-photo layout as a genuine 2 by 3 composition", () => {
    expect(getLayout("strip-2x3")).toMatchObject({ columns: 2, rows: 3, photoCount: 6 });
    expect(photoCountForLayout("strip-2x3")).toBe(6);
  });

  it("migrates both legacy layout identifiers", () => {
    expect(normalizeLayout("strip")).toBe("strip-1x3");
    expect(normalizeLayout("grid")).toBe("square-2x2");
  });
});
