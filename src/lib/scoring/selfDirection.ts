export function calculateSelfDirectionScore(input: {
  done: boolean | null | undefined;
  durationMinutes: number;
}): number | null {
  if (input.done === null || input.done === undefined) return null;
  if (!Number.isFinite(input.durationMinutes)) return null;
  if (!input.done) return 0;
  return Math.round(70 + Math.min(input.durationMinutes / 30, 1) * 30);
}
