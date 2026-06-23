import { describe, expect, it } from "vitest";
import { aiAnalysisSchema, parseJSONContent } from "@/lib/ai/schemas";
import { AIRequestError, mapStatusToAIError } from "@/lib/ai/errors";
import { createSourceHash, isAIAnalysisStale } from "@/lib/ai/sourceHash";
import { redactText } from "@/lib/ai/privacy";
import { buildMarkdownExport, escapeMarkdown } from "@/lib/export/markdown";
import { buildJSONBackup, mergeRecords, parseJSONBackup } from "@/lib/export/jsonBackup";
import { createDefaultSettings, createEmptyRecord } from "@/db/repositories";
import type { AIAnalysis } from "@/types/domain";

function sampleRecord(date = "2026-06-18") {
  return {
    ...createEmptyRecord({
      date,
      trainingDay: 1,
      phase: "建立独处安全感",
      curriculumTitle: "建立基线",
      plannedMinutes: 5
    }),
    summary: "今天 *比较* 稳定",
    completedAt: "2026-06-18T12:00:00.000Z",
    localMetrics: {
      exposureScore: 100,
      selfDirectionScore: null,
      urgeRegulationScore: null,
      relationshipBalanceScore: null,
      dependencyActivationIndex: null
    }
  };
}

describe("source hash and stale AI", () => {
  it("generates stable sourceHash", () => {
    const record = sampleRecord();
    expect(createSourceHash(record)).toBe(createSourceHash({ ...record, updatedAt: "changed" }));
  });

  it("detects stale AI analysis", () => {
    const record = sampleRecord();
    const hash = createSourceHash(record);
    expect(isAIAnalysisStale({ ...record, aiAnalysis: { ...validAnalysis(), sourceHash: hash } })).toBe(false);
    expect(isAIAnalysisStale({ ...record, summary: "changed", aiAnalysis: { ...validAnalysis(), sourceHash: hash } })).toBe(true);
  });
});

describe("markdown export", () => {
  it("sorts records by date and escapes markdown", () => {
    const markdown = buildMarkdownExport({
      records: [sampleRecord("2026-06-18"), sampleRecord("2026-06-01")],
      settings: createDefaultSettings("2026-06-01"),
      exportedAt: "2026-06-18T12:00:00.000Z",
      timezone: "Asia/Shanghai",
      includeAI: false,
      includeDrafts: false
    });
    expect(markdown.indexOf("## 2026-06-01")).toBeLessThan(markdown.indexOf("## 2026-06-18"));
    expect(markdown).toContain("\\*比较\\*");
  });

  it("escapes markdown special characters", () => {
    expect(escapeMarkdown("[a]*b_")).toBe("\\[a\\]\\*b\\_");
  });
});

describe("json backup", () => {
  it("validates schemaVersion and parses backup", () => {
    const backup = buildJSONBackup({
      exportedAt: "2026-06-18T12:00:00.000Z",
      settings: createDefaultSettings(),
      dailyRecords: [sampleRecord()],
      aiReports: [],
      drafts: []
    });
    expect(parseJSONBackup(JSON.stringify(backup)).schemaVersion).toBe(2);
  });

  it("merges imports by conflict policy", () => {
    const oldRecord = { ...sampleRecord(), updatedAt: "2026-06-18T10:00:00.000Z" };
    const newRecord = { ...sampleRecord(), updatedAt: "2026-06-18T11:00:00.000Z", summary: "new" };
    expect(mergeRecords([oldRecord], [newRecord], "skip").skipped).toBe(1);
    expect(mergeRecords([oldRecord], [newRecord], "overwrite").overwritten).toBe(1);
    expect(mergeRecords([oldRecord], [newRecord], "newer").merged[0].summary).toBe("new");
  });
});

describe("ai schema and errors", () => {
  it("validates strict AI response", () => {
    expect(aiAnalysisSchema.parse(validAnalysis()).headline).toBe("记录不足，先观察真实行为");
  });

  it("throws on empty content", () => {
    expect(() => parseJSONContent("")).toThrow("AI_EMPTY_CONTENT");
  });

  it("maps API errors", () => {
    expect(mapStatusToAIError(401)).toBeInstanceOf(AIRequestError);
    expect(mapStatusToAIError(429).code).toBe("RATE_LIMITED");
  });

  it("redacts private text", () => {
    expect(redactText("mail me a@b.com or 138 1234 5678 at https://x.test/abc 12345678")).toContain("[EMAIL]");
    expect(redactText("138 1234 5678")).toContain("[PHONE]");
    expect(redactText("https://x.test/abc")).toContain("[URL]");
    expect(redactText("number 12345678")).toContain("[NUMBER]");
  });
});

function validAnalysis(): AIAnalysis {
  return {
    version: "1.0",
    analysisDate: "2026-06-18",
    model: "deepseek-v4-flash",
    dataWindow: { startDate: "2026-06-18", endDate: "2026-06-18", recordCount: 1 },
    confidence: "low",
    headline: "记录不足，先观察真实行为",
    briefValidation: "今天的感受可以被理解。",
    tendency: "insufficient_data",
    observations: [{ evidence: "只有1条记录", interpretation: "不足以判断趋势", confidence: "low" }],
    behaviorLoop: null,
    progressSignals: [],
    attentionSignals: [],
    actions: [{ title: "记录一次冲动", durationMinutes: 10, trigger: "出现联系冲动时", instruction: "记录前后强度", successCriterion: "完成两次评分" }],
    reflectionQuestion: "今天最具体的触发是什么？",
    weeklyFocus: "先积累真实记录",
    safety: { level: "none", message: "" },
    sourceHash: "abc",
    createdAt: "2026-06-18T12:00:00.000Z",
    usage: {}
  };
}
