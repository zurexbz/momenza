import { describe, expect, it } from "vitest";
import { readImageDimensions } from "../app/lib/imageDimensions";

describe("server image dimension parsing", () => {
  it("reads an IHDR-backed PNG width and height", () => {
    const bytes = new Uint8Array(24);
    bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
    bytes.set([0x49, 0x48, 0x44, 0x52], 12);
    new DataView(bytes.buffer).setUint32(16, 1280);
    new DataView(bytes.buffer).setUint32(20, 960);
    expect(readImageDimensions(bytes.buffer)).toEqual({ width: 1280, height: 960 });
  });

  it("rejects a forged or zero-size PNG header", () => {
    const forged = new Uint8Array(24);
    forged.set([0x89, 0x50, 0x4e, 0x47], 0);
    expect(readImageDimensions(forged.buffer)).toBeNull();
  });
});
