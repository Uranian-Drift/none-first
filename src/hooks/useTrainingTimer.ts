"use client";

import { useEffect, useMemo, useState } from "react";

type TimerState = {
  durationSeconds: number;
  startedAt: number | null;
  pausedRemaining: number | null;
  finished: boolean;
};

const key = "neon-anchor-timer";

const defaultState: TimerState = {
  durationSeconds: 5 * 60,
  startedAt: null,
  pausedRemaining: null,
  finished: false
};

function readState(): TimerState {
  if (typeof window === "undefined") return defaultState;
  const raw = window.localStorage.getItem(key);
  if (!raw) return defaultState;
  try {
    return { ...defaultState, ...(JSON.parse(raw) as TimerState) };
  } catch {
    return defaultState;
  }
}

function remainingSeconds(state: TimerState, now = Date.now()): number {
  if (state.finished) return 0;
  if (state.pausedRemaining !== null) return state.pausedRemaining;
  if (!state.startedAt) return state.durationSeconds;
  return Math.max(0, state.durationSeconds - Math.floor((now - state.startedAt) / 1000));
}

export function useTrainingTimer() {
  const [state, setState] = useState<TimerState>(defaultState);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = window.setTimeout(() => setState(readState()), 0);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    window.localStorage.setItem(key, JSON.stringify(state));
  }, [state]);

  useEffect(() => {
    const id = window.setInterval(() => setTick((value) => value + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  const remaining = remainingSeconds(state);
  useEffect(() => {
    if (state.startedAt && remaining === 0 && !state.finished) {
      const id = window.setTimeout(() => setState((current) => ({ ...current, finished: true, pausedRemaining: 0 })), 0);
      return () => window.clearTimeout(id);
    }
    return undefined;
  }, [remaining, state.finished, state.startedAt, tick]);

  return useMemo(
    () => ({
      durationSeconds: state.durationSeconds,
      remainingSeconds: remaining,
      running: Boolean(state.startedAt && state.pausedRemaining === null && !state.finished),
      finished: state.finished,
      setDurationMinutes: (minutes: number) =>
        setState({ durationSeconds: minutes * 60, startedAt: null, pausedRemaining: null, finished: false }),
      start: () =>
        setState((current) => ({
          ...current,
          startedAt: Date.now(),
          pausedRemaining: null,
          finished: false,
          durationSeconds: current.pausedRemaining ?? current.durationSeconds
        })),
      pause: () =>
        setState((current) => ({
          ...current,
          pausedRemaining: remainingSeconds(current),
          startedAt: null
        })),
      end: () => setState((current) => ({ ...current, pausedRemaining: 0, finished: true, startedAt: null })),
      reset: () => setState((current) => ({ ...current, startedAt: null, pausedRemaining: null, finished: false }))
    }),
    [remaining, state.durationSeconds, state.finished, state.pausedRemaining, state.startedAt]
  );
}
