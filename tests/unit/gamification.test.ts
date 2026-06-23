import { afterEach, describe, expect, it } from "vitest";
import { achievements } from "@/data/achievements";
import { relationshipArchetypes } from "@/data/archetypes";
import { randomEvents } from "@/data/randomEvents";
import { db, initializeDatabase } from "@/db/database";
import { createEmptyRecord, deleteDailyRecord, saveDailyRecord } from "@/db/repositories";
import { sanitizeRecordForAI } from "@/lib/ai/privacy";
import { getCalibrationGuidance } from "@/lib/gamification/calibration";
import { calculateCoreMetrics, calculateRelationshipReadiness } from "@/lib/gamification/coreMetrics";
import { createDefaultGameProfile, saveBossAttempt, settleDailyRecord, unlockAchievements } from "@/lib/gamification/engine";
import { gamificationMigrationVersion, migrateGamification } from "@/lib/gamification/migration";
import { calculateEligibleLevel, collectProgressionEvidence, isChapterUnlocked } from "@/lib/gamification/progression";
import { repeatedEventRewardAmount, selectDailyEvent } from "@/lib/gamification/randomEvents";
import type { DailyRecord } from "@/types/domain";
import type { RelationshipCalibration } from "@/types/gamification";

function record(day = 1): DailyRecord {
  const item = createEmptyRecord({ date: `2026-05-${String(day).padStart(2, "0")}`, trainingDay: day, phase: "建立独处安全感", curriculumTitle: "训练", plannedMinutes: 10 });
  return {
    ...item,
    completedAt: `2026-05-${String(day).padStart(2, "0")}T10:00:00.000Z`,
    exposure: { ...item.exposure, done: true, actualMinutes: 10, lonelinessBefore: 7, lonelinessAfter: 5, emotionKeywords: ["焦虑"], bodySensations: ["胸口发紧"] },
    independentAction: { ...item.independentAction, done: true, durationMinutes: 15 },
    connection: { ...item.connection, occurred: true, type: "request", purpose: "sharing", responseDependence: 3 },
    expression: { feeling: "不安", need: "清楚", oldPattern: "追问", matureExpression: "我想确认我们的安排。" },
    regulation: { ...item.regulation, contactUrgeBefore: 8, contactUrgeAfter: 4, delayedMinutes: 10, delaySucceeded: true, boundaryKept: true }
  };
}

function calibration(): RelationshipCalibration {
  return { id: "c1", alias: "A", relationshipStage: "ambiguous", createdAt: "2026-05-01", updatedAt: "2026-05-01", confirmedFacts: ["见面一次"], projections: [], admiredTraits: [], concerns: [], reciprocitySignals: [], mismatchSignals: [], controllableActions: ["清楚表达"], uncontrollableOutcomes: ["对方选择"], nextAction: "低压力沟通", stopConditions: [] };
}

afterEach(async () => {
  await Promise.all([
    db.dailyRecords.clear(), db.rewardEvents.clear(), db.userAchievements.clear(), db.bossAttempts.clear(),
    db.randomEventHistory.clear(), db.relationshipCalibrations.clear(), db.storyProgress.clear(), db.gameProgress.clear()
  ]);
});

describe("core metrics and readiness", () => {
  it("preserves missing core values instead of treating them as zero", () => {
    const empty = createEmptyRecord({ date: "2026-05-01", trainingDay: 1, phase: "x", curriculumTitle: "x", plannedMinutes: 5 });
    const metrics = calculateCoreMetrics([{ ...empty, completedAt: "x" }]);
    expect(metrics.solitude.value).toBeNull();
    expect(metrics.expression.value).toBeNull();
  });

  it("requires seven samples and expression/relationship evidence for readiness", () => {
    expect(calculateRelationshipReadiness(calculateCoreMetrics([record(1)]))).toBeNull();
    expect(calculateRelationshipReadiness(calculateCoreMetrics(Array.from({ length: 7 }, (_, index) => record(index + 1))))).toBeTypeOf("number");
  });

  it("keeps resources separate from behavior metrics", async () => {
    const before = calculateCoreMetrics([record(1)]).emotion.value;
    await settleDailyRecord(record(1));
    expect(calculateCoreMetrics([record(1)]).emotion.value).toBe(before);
    expect(await db.rewardEvents.count()).toBeGreaterThan(0);
  });
});

describe("progression and content rules", () => {
  it("unlocks level from objective evidence", () => {
    const evidence = collectProgressionEvidence(Array.from({ length: 15 }, (_, index) => record(index + 1)));
    expect(calculateEligibleLevel(evidence)).toBe(2);
  });

  it("unlocks chapters from completed training count", () => {
    expect(isChapterUnlocked(2, Array.from({ length: 7 }, (_, index) => record(index + 1)))).toBe(true);
    expect(isChapterUnlocked(3, Array.from({ length: 7 }, (_, index) => record(index + 1)))).toBe(false);
  });

  it("ships 30 events, 15 achievements and 16 adult archetype configs", () => {
    expect(randomEvents).toHaveLength(30);
    expect(achievements).toHaveLength(15);
    expect(relationshipArchetypes).toHaveLength(16);
    expect(new Set(relationshipArchetypes.map((item) => item.genderPresentation))).toEqual(new Set(["female", "male"]));
  });

  it("defaults calibration off", () => {
    expect(createDefaultGameProfile().calibrationEnabled).toBe(false);
  });
});

describe("idempotent rewards and durable unlocks", () => {
  it("does not reward the same record twice", async () => {
    const item = record(1);
    await db.dailyRecords.put(item);
    await settleDailyRecord(item);
    const count = await db.rewardEvents.where("sourceType").equals("daily_record").count();
    await settleDailyRecord(item);
    expect(await db.rewardEvents.where("sourceType").equals("daily_record").count()).toBe(count);
  });

  it("does not reward an edited record twice", async () => {
    const original = record(1);
    original.regulation.boundaryKept = null;
    original.connection.type = "chat";
    const item = await saveDailyRecord(original);
    const before = await db.rewardEvents.where("sourceType").equals("daily_record").count();
    await saveDailyRecord({ ...item, summary: "edited", regulation: { ...item.regulation, boundaryKept: true } });
    expect(await db.rewardEvents.where("sourceType").equals("daily_record").count()).toBe(before);
    expect(await db.rewardEvents.where("sourceId").equals(item.id).filter((event) => event.rewardType === "boundary_badge").count()).toBe(0);
  });

  it("unlocks each achievement once", async () => {
    const records = [record(1)];
    await unlockAchievements(records);
    await unlockAchievements(records);
    const ids = (await db.userAchievements.toArray()).map((item) => item.achievementId);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("gives reduced reward for repeated boss completion", async () => {
    await saveBossAttempt({ bossId: "boss-silent-echo", chapterNumber: 1, reflection: "first", completed: true });
    await saveBossAttempt({ bossId: "boss-silent-echo", chapterNumber: 1, reflection: "again", completed: true });
    const energy = (await db.rewardEvents.where("sourceType").equals("boss").toArray()).filter((item) => item.rewardType === "core_energy").map((item) => item.amount);
    expect(energy.sort((a, b) => b - a)).toEqual([15, 4]);
  });
});

describe("events, calibration and privacy", () => {
  it("avoids a consecutive event and respects cooldown", () => {
    const first = selectDailyEvent(randomEvents, [], "2026-05-01", 20)!;
    const history = [{ id: "h1", eventId: first.id, date: "2026-05-01", trainingDay: 20, choiceId: "choose", completedAt: "x" }];
    expect(selectDailyEvent(randomEvents, history, "2026-05-02", 21)?.id).not.toBe(first.id);
  });

  it("reduces repeated random event reward", () => {
    const event = randomEvents[0];
    expect(repeatedEventRewardAmount(event, [])).toBe(2);
    expect(repeatedEventRewardAmount(event, [{ id: "h", eventId: event.id, date: "2026-05-01", trainingDay: 1, choiceId: "choose", completedAt: "x" }])).toBe(1);
  });

  it("saves calibration locally and returns only allowed guidance", async () => {
    const item = calibration();
    await db.relationshipCalibrations.put(item);
    expect((await db.relationshipCalibrations.get(item.id))?.alias).toBe("A");
    expect(getCalibrationGuidance(item)).toBe("可以进行一次低压力、清晰的沟通");
  });

  it("does not put calibration profiles into default AI record payload", () => {
    const payload = sanitizeRecordForAI(record(1), true);
    expect(payload).not.toHaveProperty("relationshipCalibrations");
    expect(JSON.stringify(payload)).not.toContain("对象代号");
  });
});

describe("migration and deletion", () => {
  it("migrates old records once without changing them", async () => {
    const item = record(1);
    await db.dailyRecords.put(item);
    await db.appMeta.delete("gamificationMigrationVersion");
    await db.appMeta.delete("gamificationMigrationSnapshot");
    await migrateGamification(db);
    const firstCount = await db.rewardEvents.where("sourceType").equals("daily_record").count();
    await migrateGamification(db);
    expect(await db.dailyRecords.get(item.id)).toEqual(item);
    expect(await db.rewardEvents.where("sourceType").equals("daily_record").count()).toBe(firstCount);
    expect((await db.appMeta.get("gamificationMigrationVersion"))?.value).toBe(gamificationMigrationVersion);
    expect(await db.appMeta.get("gamificationMigrationSnapshot")).toBeTruthy();
  });

  it("recalculates cores after a record is deleted without deleting achievements", async () => {
    const first = await saveDailyRecord(record(1));
    await saveDailyRecord(record(2));
    const achievementCount = await db.userAchievements.count();
    await deleteDailyRecord(first.id);
    expect((await db.gameProgress.get("default"))?.sampleSize).toBe(1);
    expect(await db.userAchievements.count()).toBe(achievementCount);
  });

  it("database initialization is retry-safe", async () => {
    await initializeDatabase();
    await initializeDatabase();
    expect(await db.gameProfile.get("default")).toBeTruthy();
  });
});
