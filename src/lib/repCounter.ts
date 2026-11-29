/** Peak counter for a phone accelerometer. Pure and free of browser APIs. */

export const MIN_REP_GAP_S = 0.6;
export const SMOOTH_ALPHA = 0.28;
export const WINDOW_S = 2.5;
export const MIN_SPAN = 1.2;
export const HIGH_RATIO = 0.62;
export const LOW_RATIO = 0.35;

export type Tracker = {
  smooth: number | null;
  samples: { t: number; v: number }[];
  phase: "seek" | "track";
  lastRepT: number | null;
  reps: number;
  repTimes: number[];
};

export function createTracker(): Tracker {
  return { smooth: null, samples: [], phase: "seek", lastRepT: null, reps: 0, repTimes: [] };
}

export function magnitude(x: number, y: number, z: number): number {
  return Math.hypot(x, y, z);
}

export function stepTracker(
  tracker: Tracker,
  t: number,
  mag: number,
): { tracker: Tracker; counted: boolean } {
  if (!Number.isFinite(t) || !Number.isFinite(mag)) return { tracker, counted: false };
  const smooth = tracker.smooth == null ? mag : tracker.smooth + SMOOTH_ALPHA * (mag - tracker.smooth);
  const samples = tracker.samples.filter((sample) => t - sample.t <= WINDOW_S);
  samples.push({ t, v: smooth });

  let phase = tracker.phase;
  let lastRepT = tracker.lastRepT;
  let reps = tracker.reps;
  const repTimes = tracker.repTimes;
  let counted = false;

  if (samples.length >= 6) {
    let min = samples[0].v;
    let max = samples[0].v;
    for (const sample of samples) {
      if (sample.v < min) min = sample.v;
      if (sample.v > max) max = sample.v;
    }
    const span = max - min;
    if (span >= MIN_SPAN) {
      const high = min + span * HIGH_RATIO;
      const low = min + span * LOW_RATIO;
      if (phase === "seek" && smooth >= high) {
        phase = "track";
      } else if (phase === "track" && smooth <= low) {
        const gapOk = lastRepT == null || t - lastRepT >= MIN_REP_GAP_S;
        if (gapOk) {
          reps += 1;
          lastRepT = t;
          repTimes.push(t);
          counted = true;
        }
        phase = "seek";
      }
    }
  }

  return {
    tracker: { smooth, samples, phase, lastRepT, reps, repTimes },
    counted,
  };
}

export function countReps(samples: { t: number; mag: number }[]): number {
  let tracker = createTracker();
  for (const sample of samples) {
    tracker = stepTracker(tracker, sample.t, sample.mag).tracker;
  }
  return tracker.reps;
}

/** One smooth hump per period, sampled at 50 Hz. */
export function humps(options: {
  start?: number;
  period: number;
  count: number;
  amplitude: number;
  base?: number;
}): { t: number; mag: number }[] {
  const start = options.start ?? 0;
  const base = options.base ?? 0;
  const dt = 0.02;
  const out: { t: number; mag: number }[] = [];
  const total = options.count * options.period;
  for (let elapsed = 0; elapsed < total; elapsed += dt) {
    const phase = (elapsed % options.period) / options.period;
    const bump = Math.sin(Math.PI * phase);
    out.push({ t: start + elapsed, mag: base + options.amplitude * bump });
  }
  return out;
}
