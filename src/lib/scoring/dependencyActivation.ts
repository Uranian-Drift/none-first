export function calculateDependencyActivationIndex(input: {
  contactUrgeBefore: number | null;
  reassuranceSeekingOccurred: boolean;
  idealizationOccurred: boolean;
  checkedRepeatedly: boolean;
  responseDependence: number | null;
}): number | null {
  const hasSignal =
    input.contactUrgeBefore !== null ||
    input.responseDependence !== null ||
    input.reassuranceSeekingOccurred ||
    input.idealizationOccurred ||
    input.checkedRepeatedly;
  if (!hasSignal) return null;
  const urgePart = ((input.contactUrgeBefore ?? 0) / 10) * 40;
  const reassurancePart = input.reassuranceSeekingOccurred ? 20 : 0;
  const idealizationPart = input.idealizationOccurred ? 15 : 0;
  const checkingPart = input.checkedRepeatedly ? 15 : 0;
  const responsePart = ((input.responseDependence ?? 0) / 10) * 10;
  return Math.round(urgePart + reassurancePart + idealizationPart + checkingPart + responsePart);
}

export function dependencyActivationLabel(score: number | null): string {
  if (score === null) return "数据不足";
  if (score <= 29) return "低激活";
  if (score <= 59) return "中等激活";
  if (score <= 79) return "较高激活";
  return "高激活";
}
