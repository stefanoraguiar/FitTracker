import { useEffect, useRef, useState } from "react";
import { playStartTick, unlockAudio } from "../lib/beep";
import { acquireWakeLock, readAcceleration, requestMotionPermission } from "../lib/motion";
import { createTracker, magnitude, stepTracker, type Tracker } from "../lib/repCounter";
import { repText } from "../lib/uiCopy";
import type { Lang } from "../types";

let stopActive: (() => void) | null = null;

export function RepCounter({
  lang,
  sound,
  onCommit,
}: {
  lang: Lang;
  sound: boolean;
  onCommit: (reps: number) => void;
}) {
  const copy = repText(lang);
  const other = repText(lang === "en" ? "pt" : "en");
  const [mode, setMode] = useState<"idle" | "live" | "error">("idle");
  const [reps, setReps] = useState(0);
  const [message, setMessage] = useState("");
  const trackerRef = useRef<Tracker>(createTracker());
  const stopRef = useRef<(() => void) | null>(null);
  const soundRef = useRef(sound);
  soundRef.current = sound;

  useEffect(() => () => stopRef.current?.(), []);

  function stopListening() {
    stopRef.current?.();
    stopRef.current = null;
  }

  async function start() {
    setMessage("");
    const permission = await requestMotionPermission();
    if (permission === "denied") {
      setMode("error");
      setMessage(copy.denied);
      return;
    }
    if (permission === "unavailable") {
      setMode("error");
      setMessage(copy.unavailable);
      return;
    }

    stopActive?.();
    trackerRef.current = createTracker();
    setReps(0);
    setMode("live");

    let lock = await acquireWakeLock();
    let sawMotion = false;
    const onMotion = (event: DeviceMotionEvent) => {
      const vector = readAcceleration(event);
      if (!vector) return;
      sawMotion = true;
      const t = (event.timeStamp > 0 ? event.timeStamp : performance.now()) / 1000;
      const step = stepTracker(trackerRef.current, t, magnitude(vector.x, vector.y, vector.z));
      trackerRef.current = step.tracker;
      if (!step.counted) return;
      setReps(step.tracker.reps);
      try {
        navigator.vibrate?.(12);
      } catch {
        /* iPhone ignores vibration */
      }
      if (soundRef.current) {
        unlockAudio();
        playStartTick();
      }
    };
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      void acquireWakeLock().then((next) => {
        lock = next;
      });
    };
    window.addEventListener("devicemotion", onMotion);
    document.addEventListener("visibilitychange", onVisible);
    const timeout = window.setTimeout(() => {
      if (sawMotion) return;
      stop();
      setMode("error");
      setMessage(copy.unavailable);
    }, 2000);

    const stop = () => {
      window.clearTimeout(timeout);
      window.removeEventListener("devicemotion", onMotion);
      document.removeEventListener("visibilitychange", onVisible);
      void lock?.release().catch(() => undefined);
      lock = null;
      if (stopActive === stop) stopActive = null;
    };
    stopRef.current = stop;
    stopActive = stop;
  }

  function adjust(delta: number) {
    setReps((current) => {
      const next = Math.max(0, current + delta);
      trackerRef.current = { ...trackerRef.current, reps: next };
      return next;
    });
  }

  function finish() {
    stopListening();
    onCommit(reps);
    setMode("idle");
  }

  if (mode === "live") {
    return (
      <div className="rep-live" data-testid="rep-live">
        <p className="rep-kicker">{copy.counting}</p>
        <p className="rep-num" aria-live="polite" data-testid="rep-count">
          {reps}
        </p>
        <div className="rep-actions">
          <button type="button" aria-label={lang === "pt" ? "Menos uma repetição" : "One rep less"} onClick={() => adjust(-1)}>
            −
          </button>
          <button type="button" className="primary" data-testid="rep-done" onClick={finish}>
            {copy.done}
          </button>
          <button type="button" aria-label={lang === "pt" ? "Mais uma repetição" : "One rep more"} onClick={() => adjust(1)}>
            +
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="rep-start">
      <button type="button" className="quiet" data-testid="start-set" onClick={() => void start()}>
        <span>{copy.start}</span>
        <span className="rep-sub">{other.start}</span>
      </button>
      {message ? (
        <p className="note" data-testid="rep-message">
          {message}
        </p>
      ) : null}
    </div>
  );
}
