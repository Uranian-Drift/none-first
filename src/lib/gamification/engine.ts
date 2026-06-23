import { achievements } from "@/data/achievements";
import { getProgressionLevel } from "@/data/progressionLevels";
import { storyChapters } from "@/data/storyChapters";
import { db } from "@/db/database";
import { nowISO } from "@/lib/date/today";
import { calculateCoreMetrics, metricsToProgress } from "@/lib/gamification/coreMetrics";
import { calculateCurrentChapter, calculateEligibleLevel, collectProgressionEvidence, isChapterUnlocked } from "@/lib/gamification/progression";
import { repeatedEventRewardAmount } from "@/lib/gamification/randomEvents";
import type { DailyRecord } from "@/types/domain";
import type { BossAttempt, GameProgress, RandomTrainingEvent, RewardEvent, RewardType } from "@/types/gamification";

type RewardSpec = { rewardType: RewardType; amount: number };

export function createDefaultGameProfile() {
  const now = nowISO();
  return {
    id: "default" as const,
    codename: "夜航学员",
    gamificationEnabled: true,
    storyEnabled: true,
    randomEventsEnabled: true,
    achievementPopupEnabled: true,
    archetypesEnabled: true,
    calibrationEnabled: false,
    characterPreference: "mixed" as const,
    motionMode: "full" as const,
    soundEnabled: false,
    createdAt: now,
    updatedAt: now
  };
}

export function rewardsForRecord(record: DailyRecord): RewardSpec[] {
  const rewards: RewardSpec[] = [{ rewardType: "core_energy", amount: 10 }];
  let extraEnergy = 0;
  if (record.exposure.done) extraEnergy += 4;
  if (record.independentAction.done) extraEnergy += 5;
  if (record.regulation.delaySucceeded) extraEnergy += 4;
  if (record.connection.occurred && record.connection.purpose !== "reassurance") extraEnergy += 4;
  if (record.expression.matureExpression.trim()) extraEnergy += 4;
  rewards[0].amount += extraEnergy;
  if (record.regulation.boundaryKept === true || record.connection.type === "request") rewards.push({ rewardType: "boundary_badge", amount: 1 });
  if (record.regulation.idealizationOccurred && (record.expression.need.trim() || record.summary.trim())) rewards.push({ rewardType: "memory_fragment", amount: 1 });
  return rewards;
}

export function buildRewardEvent(sourceType: RewardEvent["sourceType"], sourceId: string, reward: RewardSpec): RewardEvent {
  const sourceKey = `${sourceType}:${sourceId}:${reward.rewardType}`;
  return { id: sourceKey, sourceKey, sourceType, sourceId, rewardType: reward.rewardType, amount: reward.amount, createdAt: nowISO() };
}

async function putRewards(sourceType: RewardEvent["sourceType"], sourceId: string, rewards: RewardSpec[]) {
  for (const reward of rewards) {
    const event = buildRewardEvent(sourceType, sourceId, reward);
    if (!(await db.rewardEvents.get(event.id))) await db.rewardEvents.add(event);
  }
}

function unlockedAchievementIds(records: DailyRecord[]) {
  const completed = records.filter((record) => Boolean(record.completedAt));
  const count = (predicate: (record: DailyRecord) => boolean) => completed.filter(predicate).length;
  const latestId = completed.at(-1)?.id;
  return [
    ["first-log", completed.length >= 1],
    ["quiet-five", count((record) => record.exposure.done && record.exposure.actualMinutes >= 5) >= 1],
    ["quiet-fifteen", count((record) => record.exposure.done && record.exposure.actualMinutes >= 15) >= 1],
    ["three-actions", count((record) => record.independentAction.done === true) >= 3],
    ["low-energy-action", count((record) => record.independentAction.done === true && (record.independentAction.avoidanceLevel ?? 0) >= 7) >= 1],
    ["name-emotion", count((record) => record.exposure.emotionKeywords.length > 0 && record.exposure.bodySensations.length > 0) >= 1],
    ["delay-five", count((record) => record.regulation.delaySucceeded && record.regulation.delayedMinutes >= 5) >= 1],
    ["see-need", count((record) => Boolean(record.expression.need.trim())) >= 1],
    ["mature-expression", count((record) => Boolean(record.expression.matureExpression.trim())) >= 1],
    ["boundary-kept", count((record) => record.regulation.boundaryKept === true) >= 1],
    ["healthy-connection", count((record) => record.connection.occurred && record.connection.purpose !== "reassurance") >= 1],
    ["no-anxious-followup", count((record) => record.connection.occurred && !record.connection.sentFollowUpFromAnxiety) >= 1],
    ["accept-difference", count((record) => record.connection.type === "request" && Boolean(record.expression.matureExpression.trim())) >= 1],
    ["exit-projection", count((record) => record.regulation.idealizationOccurred && Boolean(record.expression.need.trim() || record.summary.trim())) >= 1],
    ["dual-navigator", completed.length >= 60]
  ].filter((entry) => entry[1]).map(([id]) => ({ id: String(id), triggerRecordId: latestId }));
}

export async function unlockAchievements(records: DailyRecord[]): Promise<void> {
  for (const unlocked of unlockedAchievementIds(records)) {
    if (await db.userAchievements.where("achievementId").equals(unlocked.id).first()) continue;
    await db.userAchievements.add({ id: crypto.randomUUID(), achievementId: unlocked.id, triggerRecordId: unlocked.triggerRecordId, unlockedAt: nowISO() });
    await putRewards("achievement", unlocked.id, [{ rewardType: "core_energy", amount: 8 }]);
  }
}

export async function syncGameProgress(): Promise<GameProgress> {
  const [records, bosses, calibrations, previous] = await Promise.all([
    db.dailyRecords.toArray(), db.bossAttempts.toArray(), db.relationshipCalibrations.toArray(), db.gameProgress.get("default")
  ]);
  const metrics = calculateCoreMetrics(records);
  const evidence = collectProgressionEvidence(records, bosses, calibrations);
  const eligibleLevel = calculateEligibleLevel(evidence);
  const level = Math.max(previous?.level ?? 0, eligibleLevel);
  for (const chapter of storyChapters) {
    const unlocked = isChapterUnlocked(chapter.chapterNumber, records);
    const completed = records.filter((record) => Boolean(record.completedAt)).length >= chapter.dayRange[1];
    const old = await db.storyProgress.where("chapterNumber").equals(chapter.chapterNumber).first();
    await db.storyProgress.put({
      id: old?.id ?? chapter.id,
      chapterNumber: chapter.chapterNumber,
      status: completed ? "completed" : unlocked ? "unlocked" : "locked",
      unlockedAt: old?.unlockedAt ?? (unlocked ? nowISO() : undefined),
      completedAt: old?.completedAt ?? (completed ? nowISO() : undefined),
      updatedAt: nowISO()
    });
    if (completed) await putRewards("chapter", chapter.id, [
      { rewardType: "memory_fragment", amount: chapter.reward.memoryFragments },
      { rewardType: "navigation_permission", amount: chapter.reward.navigationPermissions }
    ]);
  }
  const events = await db.rewardEvents.toArray();
  const totals = (type: RewardType) => events.filter((event) => event.rewardType === type).reduce((sum, event) => sum + event.amount, 0);
  const progress: GameProgress = {
    id: "default",
    level,
    levelTitle: getProgressionLevel(level).title,
    currentChapter: calculateCurrentChapter(records),
    totalCoreEnergy: totals("core_energy"),
    memoryFragments: totals("memory_fragment"),
    boundaryBadges: totals("boundary_badge"),
    navigationPermissions: totals("navigation_permission"),
    ...metricsToProgress(metrics),
    updatedAt: nowISO()
  };
  await db.gameProgress.put(progress);
  return progress;
}

export async function settleDailyRecord(record: DailyRecord): Promise<void> {
  const alreadySettled = await db.rewardEvents.where("sourceId").equals(record.id).filter((event) => event.sourceType === "daily_record").count();
  if (!alreadySettled) await putRewards("daily_record", record.id, rewardsForRecord(record));
  const records = await db.dailyRecords.toArray();
  await unlockAchievements(records);
  await syncGameProgress();
}

export async function completeRandomEvent(event: RandomTrainingEvent, date: string, trainingDay: number, choiceId: string) {
  const previous = await db.randomEventHistory.toArray();
  const existing = previous.find((item) => item.date === date);
  if (existing) return existing;
  const history = { id: crypto.randomUUID(), eventId: event.id, date, trainingDay, choiceId, completedAt: nowISO() };
  await db.randomEventHistory.add(history);
  await putRewards("random_event", history.id, [{ rewardType: event.reward.type, amount: repeatedEventRewardAmount(event, previous) }]);
  await syncGameProgress();
  return history;
}

export async function saveBossAttempt(input: { bossId: string; chapterNumber: number; reflection: string; completed: boolean }): Promise<BossAttempt> {
  const priorCompleted = await db.bossAttempts.where("bossId").equals(input.bossId).filter((attempt) => attempt.status === "completed").count();
  const now = nowISO();
  const attempt: BossAttempt = { id: crypto.randomUUID(), bossId: input.bossId, chapterNumber: input.chapterNumber, status: input.completed ? "completed" : "started", reflection: input.reflection, startedAt: now, completedAt: input.completed ? now : undefined };
  await db.bossAttempts.add(attempt);
  if (input.completed) {
    await putRewards("boss", attempt.id, priorCompleted === 0
      ? [{ rewardType: "navigation_permission", amount: 1 }, { rewardType: "core_energy", amount: 15 }]
      : [{ rewardType: "core_energy", amount: 4 }]);
  }
  await syncGameProgress();
  return attempt;
}

export async function logToolUsage(toolId: string, date: string) {
  const id = `${toolId}:${date}`;
  if (!(await db.toolsUsage.get(id))) {
    await db.toolsUsage.add({ id, toolId, date, createdAt: nowISO() });
    await putRewards("tool", id, [{ rewardType: "core_energy", amount: 2 }]);
    await syncGameProgress();
  }
}

export async function seedAchievements() {
  await db.achievements.bulkPut(achievements);
}
