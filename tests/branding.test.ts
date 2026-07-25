import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("Momenza branding", () => {
  it("appears in metadata and the primary interface", () => {
    const layout = readFileSync("app/layout.tsx", "utf8");
    const landing = readFileSync("app/stages/LandingStage.tsx", "utf8");
    expect(layout).toContain('applicationName: "Momenza"');
    expect(layout).toContain("Snap it. Play it. Keep it.");
    expect(landing).toContain("Start the Moment");
    expect(landing).toContain("PLAY IT.");
  });
});
