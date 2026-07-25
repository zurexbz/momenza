import { describe, expect, it } from "vitest";
import { movePhoto } from "../app/lib/photoOrder";

describe("canonical photo order", () => {
  it("moves the first frame into position six without losing associated data", () => {
    const photos = [
      { id: "one", caption: "first" },
      { id: "two", caption: "second" },
      { id: "three", caption: "third" },
      { id: "four", caption: "fourth" },
      { id: "five", caption: "fifth" },
      { id: "six", caption: "sixth" },
    ];
    expect(movePhoto(photos, 0, 5)).toEqual([photos[1], photos[2], photos[3], photos[4], photos[5], photos[0]]);
    expect(photos.map((photo) => photo.id)).toEqual(["one", "two", "three", "four", "five", "six"]);
  });
});
