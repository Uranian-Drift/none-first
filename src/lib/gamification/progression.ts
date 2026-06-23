import { getChapterForDay, storyChapters } from "@/data/storyChapters";
import { getProgressionLevel } from "@/data/progressionLevels";
import type { DailyRecord } from "@/types/domain";
import type { BossAttempt, RelationshipCalibration } from "@/types/gamification";

export type ProgressionEvidence = {
  completed: number;
  independentActions: number;
  noInputSessions: number;
  delayedUrges: number;
  matureExpressions: number;
  boundariesKept: number;
  clearRequests: number;
  healthyConnections: number;
  nonReassuranceConnections: number;
  steadyRecentConnections: number;
  finalBossCompleted: boolean;
  calibrationCompleted: boolean;
  longTermRuleCreated: boolean;
};

export function collectProgressionEvidence(records: DailyRecord[], bosses: BossAttempt[] = [], calibrations: RelationshipCalibration[] = []): ProgressionEvidence {
  const complete = records.filter((record) => Boolean(record.completedAt));
  const recentConnections = complete.filter((record) => record.connection.occurred).slice(-10);
  return {
    completed: complete.length,
    independentActions: complete.filter((record) => record.independentAction.done).length,
    noInputSessions: complete.filter((record) => record.exposure.done && record.exposure.actualMinutes >= 5).length,
    delayedUrges: complete.filter((record) => record.regulation.delaySucceeded && record.regulation.delayedMinutes > 0).length,
    matureExpressions: complete.filter((record) => record.expression.matureExpression.trim()).length,
    boundariesKept: complete.filter((record) => record.regulation.boundaryKept === true).length,
    clearRequests: complete.filter((record) => record.connection.type === "request" || record.expression.matureExpression.trim()).length,
    healthyConnections: complete.filter((record) => record.connection.occurred && record.connection.purpose !== "reassurance").length,
    nonReassuranceConnections: complete.filter((record) => record.connection.occurred && ["connection", "care", "sharing", "collaboration"].includes(record.connection.purpose)).length,
    steadyRecentConnections: recentConnections.filter((record) => !record.connection.checkedRepeatedly && !record.connection.sentFollowUpFromAnxiety).length,
    finalBossCompleted: bosses.some((attempt) => attempt.bossId === "boss-reality-calibration" && attempt.status === "completed"),
    calibrationCompleted: calibrations.some((item) => item.confirmedFacts.length > 0 && item.nextAction.trim() && item.stopConditions.length > 0),
    longTermRuleCreated: bosses.some((attempt) => attempt.bossId === "boss-reality-calibration" && attempt.status === "completed" && attempt.reflection.trim().length >= 20)
  };
}

export function calculateEligibleLevel(evidence: ProgressionEvidence): number {
  let level = 0;
  if (evidence.completed >= 5 && evidence.independentActions >= 3 && evidence.noInputSessions >= 1) level = 1;
  if (evidence.completed >= 15 && evidence.delayedUrges >= 5 && evidence.independentActions >= 8) level = 2;
  if (evidence.completed >= 30 && evidence.matureExpressions >= 3 && evidence.boundariesKept >= 2 && evidence.clearRequests >= 1) level = 3;
  if (evidence.completed >= 45 && evidence.healthyConnections >= 5 && evidence.nonReassuranceConnections >= 3 && evidence.steadyRecentConnections >= 3) level = 4;
  if (evidence.completed >= 60 && evidence.finalBossCompleted && evidence.calibrationCompleted && evidence.longTermRuleCreated) level = 5;
  return level;
}

export function getLevelStatus(level: number, evidence: ProgressionEvidence): { title: string; conditions: Array<{ label: string; met: boolean }> } {
  const definition = getProgressionLevel(level);
  const checks: Record<number, boolean[]> = {
    0: [true],
    1: [evidence.completed >= 5, evidence.independentActions >= 3, evidence.noInputSessions >= 1],
    2: [evidence.completed >= 15, evidence.delayedUrges >= 5, evidence.independentActions >= 8],
    3: [evidence.completed >= 30, evidence.matureExpressions >= 3, evidence.boundariesKept >= 2, evidence.clearRequests >= 1],
    4: [evidence.completed >= 45, evidence.healthyConnections >= 5, evidence.nonReassuranceConnections >= 3, evidence.steadyRecentConnections >= 3],
    5: [evidence.completed >= 60, evidence.finalBossCompleted, evidence.calibrationCompleted, evidence.longTermRuleCreated]
  };
  return { title: definition.title, conditions: definition.conditions.map((label, index) => ({ label, met: checks[level]?.[index] ?? false })) };
}

export function calculateCurrentChapter(records: DailyRecord[]): number {
  const completed = records.filter((record) => Boolean(record.completedAt)).length;
  const day = Math.min(60, Math.max(1, completed + 1));
  return getChapterForDay(day).chapterNumber;
}

export function isChapterUnlocked(chapterNumber: number, records: DailyRecord[]): boolean {
  const chapter = storyChapters.find((item) => item.chapterNumber === chapterNumber);
  if (!chapter) return false;
  return chapterNumber === 1 || records.filter((record) => Boolean(record.completedAt)).length >= chapter.dayRange[0] - 1;
}
