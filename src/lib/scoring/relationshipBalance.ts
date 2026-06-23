export function calculateRelationshipBalanceScore(input: {
  occurred: boolean;
  responseDependence: number | null;
  purpose: string;
  boundaryKept: boolean | null;
}): number | null {
  if (!input.occurred) return null;
  if (input.responseDependence === null || input.boundaryKept === null) return null;
  const dependencePart = ((10 - input.responseDependence) / 10) * 40;
  const purposePart = input.purpose && input.purpose !== "reassurance" ? 30 : 0;
  const boundaryPart = input.boundaryKept ? 30 : 0;
  return Math.round(dependencePart + purposePart + boundaryPart);
}
