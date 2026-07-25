import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("Momenza branding", () => {
  it("appears in metadata and the primary interface", () => {
    const layout = readFileSync("app/layout.tsx", "utf8");
    const landing = readFileSync("app/stages/LandingStage.tsx", "utf8");
    expect(layout).toContain('applicationName: "Momenza"');
    expect(layout).toContain("SNAP IT. PLAY IT. KEEP IT.");
    expect(landing).toContain("Start Solo Mode");
    expect(landing).toContain("Momenza Together");
    expect(landing).toContain("PLAY IT.");
    expect(landing).toContain("SNAP IT. PLAY IT. KEEP IT.");
    expect(landing).not.toContain("JEPRET");
  });
});
