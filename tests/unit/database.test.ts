import { afterEach, describe, expect, it } from "vitest";
import { db } from "@/db/database";
import { createEmptyRecord, saveDailyRecord } from "@/db/repositories";

afterEach(async () => {
  await db.dailyRecords.clear();
});

describe("indexeddb uniqueness", () => {
  it("upserts one formal record per date", async () => {
    const record = createEmptyRecord({
      date: "2026-06-18",
      trainingDay: 1,
      phase: "建立独处安全感",
      curriculumTitle: "建立基线",
      plannedMinutes: 5
    });
    await saveDailyRecord({ ...record, summary: "first" });
    await saveDailyRecord({ ...record, id: crypto.randomUUID(), summary: "second" });
    const rows = await db.dailyRecords.toArray();
    expect(rows).toHaveLength(1);
    expect(rows[0].summary).toBe("second");
  });
});
