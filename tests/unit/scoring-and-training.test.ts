import { describe, expect, it } from "vitest";
import { calculateTrainingDay } from "@/lib/training/progress";
import { calculateExposureScore } from "@/lib/scoring/exposure";
import { calculateSelfDirectionScore } from "@/lib/scoring/selfDirection";
import { calculateUrgeRegulationScore } from "@/lib/scoring/urgeRegulation";
import { calculateRelationshipBalanceScore } from "@/lib/scoring/relationshipBalance";
import { calculateDependencyActivationIndex } from "@/lib/scoring/dependencyActivation";
import { createDefaultSettings } from "@/db/repositories";

describe("training day calculation", () => {
  it("advances by completed record count", () => {
    const settings = createDefaultSettings("2026-06-01");
    expect(
      calculateTrainingDay(
        settings,
        [
          { date: "2026-06-01", completedAt: "x", trainingDay: 1 },
          { date: "2026-06-02", completedAt: "x", trainingDay: 2 },
          { date: "2026-06-03", completedAt: "x", trainingDay: 3 }
        ],
        "2026-06-09"
      )
    ).toBe(4);
  });

  it("advances by calendar date when configured", () => {
    const settings = { ...createDefaultSettings("2026-06-01"), progressionMode: "calendar" as const };
    expect(calculateTrainingDay(settings, [], "2026-06-09")).toBe(9);
  });

  it("keeps an existing same-day record training day", () => {
    const settings = createDefaultSettings("2026-06-01");
    expect(calculateTrainingDay(settings, [{ date: "2026-06-18", completedAt: "x", trainingDay: 8 }], "2026-06-18")).toBe(8);
  });
});

describe("local scores", () => {
  it("calculates exposure score", () => {
    expect(calculateExposureScore({ done: true, plannedMinutes: 10, actualMinutes: 5 })).toBe(85);
    expect(calculateExposureScore({ done: false, plannedMinutes: 10, actualMinutes: 10 })).toBe(0);
  });

  it("calculates self direction score and preserves missing data", () => {
    expect(calculateSelfDirectionScore({ done: true, durationMinutes: 15 })).toBe(85);
    expect(calculateSelfDirectionScore({ done: null, durationMinutes: 0 })).toBeNull();
  });

  it("calculates urge regulation only when triggered", () => {
    expect(calculateUrgeRegulationScore({ contactUrgeBefore: 8, contactUrgeAfter: 4, delayedMinutes: 10, delaySucceeded: true })).toBe(85);
    expect(calculateUrgeRegulationScore({ contactUrgeBefore: 0, contactUrgeAfter: 0, delayedMinutes: 0, delaySucceeded: false })).toBeNull();
  });

  it("calculates relationship balance only for interactions", () => {
    expect(calculateRelationshipBalanceScore({ occurred: true, responseDependence: 2, purpose: "connection", boundaryKept: true })).toBe(92);
    expect(calculateRelationshipBalanceScore({ occurred: false, responseDependence: null, purpose: "", boundaryKept: null })).toBeNull();
  });

  it("calculates dependency activation without treating missing as zero", () => {
    expect(calculateDependencyActivationIndex({ contactUrgeBefore: null, reassuranceSeekingOccurred: false, idealizationOccurred: false, checkedRepeatedly: false, responseDependence: null })).toBeNull();
    expect(calculateDependencyActivationIndex({ contactUrgeBefore: 8, reassuranceSeekingOccurred: true, idealizationOccurred: true, checkedRepeatedly: true, responseDependence: 5 })).toBe(87);
  });
});
