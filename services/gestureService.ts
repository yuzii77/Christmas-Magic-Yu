import { HandGesture } from '../types';

// Helper to calculate distance between two 3D points
const distance = (p1: any, p2: any) => {
  return Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2) + Math.pow(p1.z - p2.z, 2));
};

export const detectGesture = (landmarks: any[]): HandGesture => {
  if (!landmarks || landmarks.length === 0) return HandGesture.NONE;

  const wrist = landmarks[0];
  const thumbTip = landmarks[4];
  const indexTip = landmarks[8];
  const middleTip = landmarks[12];
  const ringTip = landmarks[16];
  const pinkyTip = landmarks[20];

  // 1. Detect Pinch (Thumb close to Index)
  const pinchDist = distance(thumbTip, indexTip);
  if (pinchDist < 0.05) {
    return HandGesture.PINCH;
  }

  // 2. Detect Fist (Fingertips close to wrist/palm center)
  // We check if fingertips are closer to the wrist than the PIP joints (knuckles roughly)
  // Simplified: Check average distance of tips to wrist.
  const tips = [indexTip, middleTip, ringTip, pinkyTip];
  const avgDistToWrist = tips.reduce((acc, tip) => acc + distance(tip, wrist), 0) / 4;

  // Thresholds depend on coordinate normalization, typically Mediapipe is 0-1.
  // A tight fist usually brings tips very close to wrist relative to hand size.
  // However, a better check for "Open" vs "Closed" is often checking if tips are below a certain knuckle landmark.
  // Let's use a simple distance threshold heuristic.
  if (avgDistToWrist < 0.25) { 
    return HandGesture.FIST;
  }

  // 3. Detect Open Palm (Fingers extended)
  // If not fist and not pinch, and fingers are spread out.
  if (avgDistToWrist > 0.35) {
    return HandGesture.OPEN_PALM;
  }

  return HandGesture.NONE;
};