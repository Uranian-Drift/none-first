export function calculateUrgeRegulationScore(input: {
  contactUrgeBefore: number | null;
  contactUrgeAfter: number | null;
  delayedMinutes: number;
  delaySucceeded: boolean;
}): number | null {
  if (input.contactUrgeBefore === null || input.contactUrgeBefore <= 0) return null;
  if (input.contactUrgeAfter === null) return null;
  const delayPart = Math.min(input.delayedMinutes / 10, 1) * 40;
  const successPart = input.delaySucceeded ? 30 : 0;
  const reductionPart =
    (Math.max(input.contactUrgeBefore - input.contactUrgeAfter, 0) / Math.max(input.contactUrgeBefore, 1)) * 30;
  return Math.round(delayPart + successPart + reductionPart);
}
