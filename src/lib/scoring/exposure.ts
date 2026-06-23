export function calculateExposureScore(input: {
  done: boolean;
  plannedMinutes: number;
  actualMinutes: number;
}): number | null {
  if (!Number.isFinite(input.plannedMinutes) || !Number.isFinite(input.actualMinutes)) return null;
  if (!input.done) return 0;
  return Math.round(70 + Math.min(input.actualMinutes / Math.max(input.plannedMinutes, 1), 1) * 30);
}
