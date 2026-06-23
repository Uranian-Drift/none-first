import { differenceInCalendarDays, parseISO } from "date-fns";
import type { AppSettings, DailyRecord } from "@/types/domain";
import { clampNumber } from "@/lib/date/today";

export function calculateTrainingDay(
  settings: Pick<AppSettings, "trainingStartDate" | "progressionMode" | "manualTrainingDay">,
  records: Array<Pick<DailyRecord, "date" | "completedAt" | "trainingDay">>,
  targetDate: string
): number {
  if (settings.manualTrainingDay) {
    return clampNumber(Math.round(settings.manualTrainingDay), 1, 9999);
  }

  const existing = records.find((record) => record.date === targetDate);
  if (existing) {
    return clampNumber(existing.trainingDay, 1, 9999);
  }

  if (settings.progressionMode === "calendar") {
    const diff = differenceInCalendarDays(parseISO(targetDate), parseISO(settings.trainingStartDate));
    return clampNumber(diff + 1, 1, 9999);
  }

  const completedDays = new Set(records.filter((record) => record.completedAt).map((record) => record.trainingDay));
  return clampNumber(completedDays.size + 1, 1, 9999);
}

export function completedRecordCount(records: Array<Pick<DailyRecord, "completedAt">>): number {
  return records.filter((record) => Boolean(record.completedAt)).length;
}
