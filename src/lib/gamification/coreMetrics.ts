import type { DailyRecord } from "@/types/domain";
import type { CoreKey, GameProgress } from "@/types/gamification";

export type CoreMetricResult = { value: number | null; evidenceCount: number };
export type CoreMetricsResult = Record<CoreKey, CoreMetricResult> & { sampleSize: number };

const clamp = (value: number) => Math.max(0, Math.min(100, Math.round(value)));
const average = (values: number[]) => (values.length ? clamp(values.reduce((sum, value) => sum + value, 0) / values.length) : null);

function solitudeScore(record: DailyRecord): number | null {
  const values: number[] = [];
  if (record.exposure.done) values.push(55 + Math.min(35, record.exposure.actualMinutes * 2));
  if (record.exposure.lonelinessBefore !== null && record.exposure.lonelinessAfter !== null) {
    values.push(55 + (record.exposure.lonelinessBefore - record.exposure.lonelinessAfter) * 5);
  }
  if (record.exposure.firstEscapeUrgeMinute !== null) values.push(45 + Math.min(45, record.exposure.firstEscapeUrgeMinute * 3));
  if (record.exposure.bodySensations.length) values.push(72);
  return average(values);
}

function actionScore(record: DailyRecord): number | null {
  const values: number[] = [];
  if (record.independentAction.done !== null) {
    values.push(record.independentAction.done ? 60 + Math.min(35, record.independentAction.durationMinutes) : 25);
  }
  if (record.selfRatings.behavioralStability !== null) values.push(record.selfRatings.behavioralStability * 10);
  return average(values);
}

function emotionScore(record: DailyRecord): number | null {
  const values: number[] = [];
  if (record.exposure.emotionKeywords.length) values.push(70 + Math.min(15, record.exposure.emotionKeywords.length * 3));
  if (record.exposure.bodySensations.length) values.push(72);
  if (record.regulation.contactUrgeBefore !== null && record.regulation.contactUrgeAfter !== null) {
    values.push(50 + (record.regulation.contactUrgeBefore - record.regulation.contactUrgeAfter) * 5);
  }
  if (record.regulation.delayedMinutes > 0) values.push(record.regulation.delaySucceeded ? 70 + Math.min(25, record.regulation.delayedMinutes) : 45);
  if (record.selfRatings.emotionalStability !== null) values.push(record.selfRatings.emotionalStability * 10);
  return average(values);
}

function expressionScore(record: DailyRecord): number | null {
  const fields = [record.expression.feeling.trim(), record.expression.need.trim(), record.expression.oldPattern.trim(), record.expression.matureExpression.trim()];
  if (!fields.some(Boolean) && record.connection.type !== "request") return null;
  let score = 30;
  if (fields[0]) score += 15;
  if (fields[1]) score += 20;
  if (fields[2]) score += 10;
  if (fields[3]) score += 20;
  if (record.connection.type === "request") score += 10;
  if (record.regulation.boundaryKept === true) score += 10;
  return clamp(score);
}

function relationshipScore(record: DailyRecord): number | null {
  const observed = record.connection.occurred || record.regulation.boundaryKept !== null || record.connection.responseDependence !== null;
  if (!observed) return null;
  let score = 45;
  if (record.connection.occurred) score += 10;
  if (["connection", "care", "sharing", "collaboration"].includes(record.connection.purpose)) score += 15;
  if (record.connection.responseDependence !== null) score += (10 - record.connection.responseDependence) * 2;
  if (record.connection.checkedRepeatedly) score -= 15;
  if (record.connection.sentFollowUpFromAnxiety) score -= 20;
  if (record.regulation.boundaryKept === true) score += 15;
  if (record.regulation.boundaryKept === false) score -= 10;
  return clamp(score);
}

export function calculateCoreMetrics(records: DailyRecord[]): CoreMetricsResult {
  const recent = [...records]
    .filter((record) => Boolean(record.completedAt))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-30);
  const scorers: Record<CoreKey, (record: DailyRecord) => number | null> = {
    solitude: solitudeScore,
    action: actionScore,
    emotion: emotionScore,
    expression: expressionScore,
    relationship: relationshipScore
  };
  const result = {} as Record<CoreKey, CoreMetricResult>;
  for (const key of Object.keys(scorers) as CoreKey[]) {
    const values = recent.map(scorers[key]).filter((value): value is number => value !== null);
    result[key] = { value: average(values), evidenceCount: values.length };
  }
  return { ...result, sampleSize: recent.length };
}

export function calculateRelationshipReadiness(metrics: CoreMetricsResult): number | null {
  if (metrics.sampleSize < 7 || metrics.expression.evidenceCount === 0 || metrics.relationship.evidenceCount === 0) return null;
  const values = {
    solitude: metrics.solitude.value,
    action: metrics.action.value,
    emotion: metrics.emotion.value,
    expression: metrics.expression.value,
    relationship: metrics.relationship.value
  };
  if (Object.values(values).some((value) => value === null)) return null;
  return clamp(
    values.solitude! * 0.2 + values.action! * 0.15 + values.emotion! * 0.2 + values.expression! * 0.2 + values.relationship! * 0.25
  );
}

export function metricsToProgress(metrics: CoreMetricsResult): Pick<GameProgress, "solitudeCore" | "actionCore" | "emotionCore" | "expressionCore" | "relationshipCore" | "relationshipReadiness" | "sampleSize"> {
  return {
    solitudeCore: metrics.solitude.value,
    actionCore: metrics.action.value,
    emotionCore: metrics.emotion.value,
    expressionCore: metrics.expression.value,
    relationshipCore: metrics.relationship.value,
    relationshipReadiness: calculateRelationshipReadiness(metrics),
    sampleSize: metrics.sampleSize
  };
}
