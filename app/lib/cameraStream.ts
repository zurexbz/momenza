type VideoTarget = Pick<HTMLVideoElement, "srcObject" | "readyState" | "play" | "addEventListener" | "removeEventListener">;

export async function attachMediaStream(video: VideoTarget, stream: MediaStream): Promise<void> {
  if (video.srcObject !== stream) video.srcObject = stream;
  if (video.readyState >= 1) {
    await video.play();
    return;
  }

  await new Promise<void>((resolve, reject) => {
    const onMetadata = () => {
      video.removeEventListener("loadedmetadata", onMetadata);
      video.play().then(resolve).catch(reject);
    };
    video.addEventListener("loadedmetadata", onMetadata, { once: true });
  });
}

export function stopMediaStream(stream: MediaStream | null): void {
  stream?.getTracks().forEach((track) => track.stop());
}
