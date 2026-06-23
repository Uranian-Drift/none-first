import type { DailyRecord } from "@/types/domain";

const emailRegex = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const phoneRegex = /(?<!\d)(?:\+?\d[\d\s-]{7,}\d)(?!\d)/g;
const urlRegex = /https?:\/\/[^\s]+/gi;
const longNumberRegex = /\b\d{6,}\b/g;

export function redactText(text: string): string {
  return text
    .replace(emailRegex, "[EMAIL]")
    .replace(phoneRegex, "[PHONE]")
    .replace(urlRegex, "[URL]")
    .replace(longNumberRegex, "[NUMBER]");
}

export function sanitizeRecordForAI(record: DailyRecord, includeFreeText: boolean): Record<string, unknown> {
  return {
    date: record.date,
    trainingDay: record.trainingDay,
    phase: record.phase,
    curriculumTitle: record.curriculumTitle,
    exposure: {
      done: record.exposure.done,
      plannedMinutes: record.exposure.plannedMinutes,
      actualMinutes: record.exposure.actualMinutes,
      mode: record.exposure.mode,
      lonelinessBefore: record.exposure.lonelinessBefore,
      lonelinessAfter: record.exposure.lonelinessAfter,
      emotionKeywords: record.exposure.emotionKeywords,
      bodySensations: record.exposure.bodySensations,
      firstEscapeUrgeMinute: record.exposure.firstEscapeUrgeMinute,
      notes: includeFreeText ? redactText(record.exposure.notes) : ""
    },
    independentAction: {
      done: record.independentAction.done,
      category: record.independentAction.category,
      durationMinutes: record.independentAction.durationMinutes,
      avoidanceLevel: record.independentAction.avoidanceLevel,
      content: includeFreeText ? redactText(record.independentAction.content) : ""
    },
    connection: {
      occurred: record.connection.occurred,
      type: record.connection.type,
      purpose: record.connection.purpose,
      relationshipCategory: record.connection.relationshipCategory,
      responseDependence: record.connection.responseDependence,
      checkedRepeatedly: record.connection.checkedRepeatedly,
      sentFollowUpFromAnxiety: record.connection.sentFollowUpFromAnxiety,
      notes: includeFreeText ? redactText(record.connection.notes) : ""
    },
    expression: includeFreeText
      ? {
          feeling: redactText(record.expression.feeling),
          need: redactText(record.expression.need),
          oldPattern: redactText(record.expression.oldPattern),
          matureExpression: redactText(record.expression.matureExpression)
        }
      : {},
    regulation: record.regulation,
    selfRatings: record.selfRatings,
    localMetrics: record.localMetrics,
    summary: includeFreeText ? redactText(record.summary) : ""
  };
}

export function buildAIPayload(records: DailyRecord[], includeFreeText: boolean): {
  records: Array<Record<string, unknown>>;
  structuredFieldCount: number;
  redactions: string[];
  includesFreeText: boolean;
  dateRange: { startDate: string; endDate: string };
} {
  const sorted = [...records].sort((a, b) => a.date.localeCompare(b.date));
  const json = sorted.map((record) => sanitizeRecordForAI(record, includeFreeText));
  return {
    records: json,
    structuredFieldCount: JSON.stringify(json).match(/":/g)?.length ?? 0,
    redactions: ["邮箱替换为 [EMAIL]", "手机号替换为 [PHONE]", "URL替换为 [URL]", "连续长数字替换为 [NUMBER]", "数据库ID和真实姓名字段不发送"],
    includesFreeText: includeFreeText,
    dateRange: {
      startDate: sorted[0]?.date ?? "",
      endDate: sorted.at(-1)?.date ?? ""
    }
  };
}
