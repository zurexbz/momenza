export const GESTURE_THRESHOLDS = {
  pinchDistance: 0.052,
  confidence: 0.55,
  cooldownMs: 1800,
} as const;

export type TrackedGesture = "pinch" | "open-palm" | "none";

export type GestureFeedback = {
  gesture: TrackedGesture;
  confidence: number;
  readiness: number;
  handDetected: boolean;
  guidance: "No hand detected" | "Move your hand into frame" | "Move closer" | "Keep your hand steady" | "Great tracking";
};

export type HandLandmark = { x: number; y: number; z: number; visibility?: number };

function distance(a: HandLandmark, b: HandLandmark): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

export type HandReadinessMeasurement = Pick<GestureFeedback, "readiness" | "handDetected" | "guidance">;

function clamp(value: number, minimum = 0, maximum = 1): number {
  return Math.min(maximum, Math.max(minimum, value));
}

export function measureHandReadiness(
  landmarks: HandLandmark[],
  previousLandmarks: HandLandmark[] = [],
): HandReadinessMeasurement {
  if (landmarks.length < 21) {
    return { readiness: 0, handDetected: false, guidance: "No hand detected" };
  }

  const complete = clamp(landmarks.length / 21);
  const visible = landmarks.filter((point) => (point.visibility ?? 1) >= 0.5).length / landmarks.length;
  const inFrame = landmarks.filter((point) => point.x >= 0.04 && point.x <= 0.96 && point.y >= 0.04 && point.y <= 0.96).length / landmarks.length;
  const xs = landmarks.map((point) => point.x);
  const ys = landmarks.map((point) => point.y);
  const area = (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys));
  const sizeScore = clamp((area - 0.025) / 0.16);
  const movement = previousLandmarks.length >= 21
    ? landmarks.reduce((sum, point, index) => sum + distance(point, previousLandmarks[index]), 0) / landmarks.length
    : 0.018;
  const stability = clamp(1 - movement / 0.075);
  const readiness = clamp(complete * 0.22 + visible * 0.18 + inFrame * 0.25 + sizeScore * 0.2 + stability * 0.15);

  if (inFrame < 0.82) return { readiness, handDetected: true, guidance: "Move your hand into frame" };
  if (sizeScore < 0.45) return { readiness, handDetected: true, guidance: "Move closer" };
  if (stability < 0.55) return { readiness, handDetected: true, guidance: "Keep your hand steady" };
  return { readiness, handDetected: true, guidance: "Great tracking" };
}

export function smoothHandReadiness(previous: number, next: number, handDetected: boolean, alpha = 0.24): number {
  if (!handDetected) return Math.max(0, previous * 0.45);
  return clamp(previous + (next - previous) * alpha);
}

function classifyLandmarks(landmarks: HandLandmark[], previousLandmarks: HandLandmark[], previousReadiness: number): GestureFeedback {
  const measurement = measureHandReadiness(landmarks, previousLandmarks);
  const readiness = smoothHandReadiness(previousReadiness, measurement.readiness, measurement.handDetected);
  if (landmarks.length < 21) return { gesture: "none", confidence: 0, ...measurement, readiness };
  const pinch = distance(landmarks[4], landmarks[8]);
  if (pinch < GESTURE_THRESHOLDS.pinchDistance) {
    return { gesture: "pinch", confidence: Math.min(0.99, 1 - pinch * 8), ...measurement, readiness };
  }

  const extended = [8, 12, 16, 20].filter((tip) => landmarks[tip].y < landmarks[tip - 2].y).length;
  if (extended >= 4) return { gesture: "open-palm", confidence: 0.86, ...measurement, readiness };
  return { gesture: "none", confidence: 0.42, ...measurement, readiness };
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
  let previousLandmarks: HandLandmark[] = [];
  let smoothedReadiness = 0;
  const detect = () => {
    if (!active) return;
    if (video.readyState >= 2 && video.currentTime !== lastVideoTime) {
      lastVideoTime = video.currentTime;
      const result = landmarker.detectForVideo(video, performance.now());
      const landmarks = (result.landmarks[0] ?? []) as HandLandmark[];
      const feedback = classifyLandmarks(landmarks, previousLandmarks, smoothedReadiness);
      smoothedReadiness = feedback.readiness;
      previousLandmarks = landmarks;
      onFeedback(feedback);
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
