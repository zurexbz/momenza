export const GESTURE_THRESHOLDS = {
  pinchDistance: 0.052,
  confidence: 0.55,
  cooldownMs: 1800,
} as const;

export type TrackedGesture = "pinch" | "open-palm" | "none";

export type GestureFeedback = {
  gesture: TrackedGesture;
  confidence: number;
};

export type HandLandmark = { x: number; y: number; z: number };

function distance(a: HandLandmark, b: HandLandmark): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

function classifyLandmarks(landmarks: HandLandmark[]): GestureFeedback {
  if (landmarks.length < 21) return { gesture: "none", confidence: 0 };
  const pinch = distance(landmarks[4], landmarks[8]);
  if (pinch < GESTURE_THRESHOLDS.pinchDistance) {
    return { gesture: "pinch", confidence: Math.min(0.99, 1 - pinch * 8) };
  }

  const extended = [8, 12, 16, 20].filter((tip) => landmarks[tip].y < landmarks[tip - 2].y).length;
  if (extended >= 4) return { gesture: "open-palm", confidence: 0.86 };
  return { gesture: "none", confidence: 0.42 };
}

export async function startHandTracking(
  video: HTMLVideoElement,
  onFeedback: (feedback: GestureFeedback) => void,
  onLandmarks?: (landmarks: HandLandmark[]) => void,
): Promise<() => void> {
  const { FilesetResolver, HandLandmarker } = await import("@mediapipe/tasks-vision");
  const vision = await FilesetResolver.forVisionTasks(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm",
  );
  const landmarker = await HandLandmarker.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath:
        "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
      delegate: "GPU",
    },
    runningMode: "VIDEO",
    numHands: 1,
    minHandDetectionConfidence: GESTURE_THRESHOLDS.confidence,
    minTrackingConfidence: GESTURE_THRESHOLDS.confidence,
  });

  let animationFrame = 0;
  let active = true;
  let lastVideoTime = -1;
  const detect = () => {
    if (!active) return;
    if (video.readyState >= 2 && video.currentTime !== lastVideoTime) {
      lastVideoTime = video.currentTime;
      const result = landmarker.detectForVideo(video, performance.now());
      const landmarks = (result.landmarks[0] ?? []) as HandLandmark[];
      onFeedback(classifyLandmarks(landmarks));
      onLandmarks?.(landmarks);
    }
    animationFrame = requestAnimationFrame(detect);
  };
  detect();

  return () => {
    active = false;
    cancelAnimationFrame(animationFrame);
    landmarker.close();
  };
}
