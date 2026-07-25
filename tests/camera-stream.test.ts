import { describe, expect, it, vi } from "vitest";
import { attachMediaStream, stopMediaStream } from "../app/lib/cameraStream";

describe("shared camera lifecycle", () => {
  it("reattaches one stream across calibration substeps without requesting another", async () => {
    const stream = { getTracks: () => [] } as unknown as MediaStream;
    const play = vi.fn(async () => undefined);
    const video = {
      srcObject: null,
      readyState: 1,
      play,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    } as unknown as HTMLVideoElement;

    await attachMediaStream(video, stream);
    await attachMediaStream(video, stream);
    expect(video.srcObject).toBe(stream);
    expect(play).toHaveBeenCalledTimes(2);
  });

  it("stops every track when the camera flow ends", () => {
    const stopOne = vi.fn();
    const stopTwo = vi.fn();
    const stream = { getTracks: () => [{ stop: stopOne }, { stop: stopTwo }] } as unknown as MediaStream;
    stopMediaStream(stream);
    expect(stopOne).toHaveBeenCalledOnce();
    expect(stopTwo).toHaveBeenCalledOnce();
  });
});
