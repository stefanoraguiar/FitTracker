import { describe, expect, it } from "vitest";
import { countReps, createTracker, humps, magnitude, MIN_REP_GAP_S, stepTracker } from "./repCounter";

describe("magnitude", () => {
  it("is the vector length", () => {
    expect(magnitude(3, 4, 0)).toBe(5);
  });
});

describe("countReps", () => {
  it("ignores a still phone", () => {
    const samples = Array.from({ length: 200 }, (_, i) => ({
      t: i * 0.02,
      mag: 9.81 + Math.sin(i * 1.7) * 0.08,
    }));
    expect(countReps(samples)).toBe(0);
  });

  it("counts one hump per second for an arm-sized signal", () => {
    const samples = humps({ period: 1, count: 6, amplitude: 4, base: 0.4 });
    expect(countReps(samples)).toBe(6);
  });

  it("counts the same way for a larger pocket-sized signal", () => {
    const samples = humps({ period: 1.2, count: 5, amplitude: 8, base: 9.5 });
    expect(countReps(samples)).toBe(5);
  });

  it("does not double-count peaks closer than the minimum gap", () => {
    const samples = humps({ period: 0.35, count: 12, amplitude: 6, base: 0.2 });
    let tracker = createTracker();
    for (const sample of samples) tracker = stepTracker(tracker, sample.t, sample.mag).tracker;
    expect(tracker.reps).toBeGreaterThan(0);
    expect(tracker.reps).toBeLessThan(12);
    for (let i = 1; i < tracker.repTimes.length; i += 1) {
      expect(tracker.repTimes[i] - tracker.repTimes[i - 1]).toBeGreaterThanOrEqual(MIN_REP_GAP_S - 0.02);
    }
  });
});
