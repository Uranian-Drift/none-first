import type { NeonAnchorDatabase } from "@/db/database";
import { nowISO } from "@/lib/date/today";
import { buildRewardEvent, createDefaultGameProfile, rewardsForRecord, seedAchievements, syncGameProgress, unlockAchievements } from "@/lib/gamification/engine";

export const gamificationMigrationVersion = 1;

export async function migrateGamification(database: NeonAnchorDatabase): Promise<void> {
  const marker = await database.appMeta.get("gamificationMigrationVersion");
  await seedAchievements();
  if (!(await database.gameProfile.get("default"))) await database.gameProfile.put(createDefaultGameProfile());
  if (Number(marker?.value ?? 0) >= gamificationMigrationVersion) {
    if (!(await database.gameProgress.get("default"))) await syncGameProgress();
    return;
  }

  const [records, settings, aiReports, drafts] = await Promise.all([
    database.dailyRecords.toArray(), database.settings.toArray(), database.aiReports.toArray(), database.drafts.toArray()
  ]);
  if (!(await database.appMeta.get("gamificationMigrationSnapshot"))) {
    await database.appMeta.put({
      key: "gamificationMigrationSnapshot",
      value: { exportedAt: nowISO(), settings, dailyRecords: records, aiReports, drafts },
      updatedAt: nowISO()
    });
  }

  const historicalRewards = records.flatMap((record) =>
    rewardsForRecord(record).map((reward) => buildRewardEvent("daily_record", record.id, reward))
  );
  if (historicalRewards.length) await database.rewardEvents.bulkPut(historicalRewards);
  await unlockAchievements(records);
  await syncGameProgress();
  await database.appMeta.put({ key: "gamificationMigrationVersion", value: gamificationMigrationVersion, updatedAt: nowISO() });
}
