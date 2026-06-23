import { format, parseISO } from "date-fns";

export function todayISO(date = new Date()): string {
  return format(date, "yyyy-MM-dd");
}

export function displayDate(date: string): string {
  return format(parseISO(date), "yyyy年MM月dd日");
}

export function nowISO(): string {
  return new Date().toISOString();
}

export function clampNumber(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
