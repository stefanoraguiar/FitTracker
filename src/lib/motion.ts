export type MotionPermission = "granted" | "denied" | "unavailable";

type MotionEventWithPermission = {
  requestPermission?: () => Promise<"granted" | "denied">;
};

/** Must be called from the tap that starts a set. iOS only shows the prompt from a gesture. */
export async function requestMotionPermission(): Promise<MotionPermission> {
  if (typeof window === "undefined" || typeof window.DeviceMotionEvent === "undefined") return "unavailable";
  const motion = window.DeviceMotionEvent as unknown as MotionEventWithPermission;
  if (typeof motion.requestPermission === "function") {
    try {
      const result = await motion.requestPermission();
      return result === "granted" ? "granted" : "denied";
    } catch {
      return "denied";
    }
  }
  return "granted";
}

export function readAcceleration(event: DeviceMotionEvent): { x: number; y: number; z: number } | null {
  const linear = event.acceleration;
  if (usable(linear) && !(linear.x === 0 && linear.y === 0 && linear.z === 0)) {
    return { x: linear.x as number, y: linear.y as number, z: linear.z as number };
  }
  const withGravity = event.accelerationIncludingGravity;
  if (!usable(withGravity)) return null;
  return { x: withGravity.x as number, y: withGravity.y as number, z: withGravity.z as number };
}

function usable(vector: DeviceMotionEvent["acceleration"]): vector is { x: number; y: number; z: number } {
  return !!vector && Number.isFinite(vector.x) && Number.isFinite(vector.y) && Number.isFinite(vector.z);
}

export async function acquireWakeLock(): Promise<WakeLockSentinel | null> {
  try {
    if (!navigator.wakeLock) return null;
    return await navigator.wakeLock.request("screen");
  } catch {
    return null;
  }
}
