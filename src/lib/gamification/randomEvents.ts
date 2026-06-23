import type { RandomEventHistory, RandomTrainingEvent } from "@/types/gamification";

const daysBetween = (a: string, b: string) => Math.abs((new Date(`${a}T00:00:00`).getTime() - new Date(`${b}T00:00:00`).getTime()) / 86_400_000);

export function selectDailyEvent(events: RandomTrainingEvent[], history: RandomEventHistory[], date: string, trainingDay: number): RandomTrainingEvent | null {
  const existing = history.find((item) => item.date === date);
  if (existing) return events.find((event) => event.id === existing.eventId) ?? null;
  const latest = [...history].sort((a, b) => b.date.localeCompare(a.date))[0];
  const eligible = events.filter((event) => {
    if (trainingDay < event.minimumDay || trainingDay > event.maximumDay || event.id === latest?.eventId) return false;
    const previous = [...history].reverse().find((item) => item.eventId === event.id);
    return !previous || daysBetween(date, previous.date) >= event.cooldownDays;
  });
  if (!eligible.length) return null;
  const hash = [...date].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0, trainingDay);
  return eligible[hash % eligible.length];
}

export function repeatedEventRewardAmount(event: RandomTrainingEvent, history: RandomEventHistory[]): number {
  return history.some((item) => item.eventId === event.id) ? Math.max(1, Math.floor(event.reward.amount / 2)) : event.reward.amount;
}
