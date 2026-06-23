"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { Award, LockKeyhole } from "lucide-react";
import { achievements } from "@/data/achievements";
import { db } from "@/db/database";
import { useDatabaseReady } from "@/hooks/useDatabaseReady";
import { AppShell } from "@/components/layout/AppShell";
import { ArchiveSubnav } from "@/components/gamification/ArchiveSubnav";
import { Card, SectionTitle } from "@/components/ui/Card";
import { DatabaseErrorCard } from "@/components/ui/DatabaseErrorCard";

export function AchievementsClient() {
  const { ready, error, retry } = useDatabaseReady();
  const profile = useLiveQuery(() => db.gameProfile.get("default"), []);
  const unlocks = useLiveQuery(() => db.userAchievements.toArray(), [], []);
  if (error) return <AppShell title="成就"><DatabaseErrorCard message={error} onRetry={retry} /></AppShell>;
  if (!ready || !profile) return <AppShell title="成就"><Card>正在读取成就...</Card></AppShell>;
  return <AppShell title="成就档案"><ArchiveSubnav calibrationEnabled={profile.calibrationEnabled} /><Card><SectionTitle title={`${unlocks.length} / ${achievements.length} 已达成`} desc="成就记录首次出现的真实行为，不因后续波动取消。" /></Card><div className="grid gap-3 md:grid-cols-2">{achievements.map((achievement) => { const unlocked = unlocks.find((item) => item.achievementId === achievement.id); return <Card key={achievement.id} className={unlocked ? "" : "opacity-60"}><div className="flex items-start gap-3">{unlocked ? <Award className="h-5 w-5 shrink-0 text-purple-200" /> : <LockKeyhole className="h-5 w-5 shrink-0 text-slate-500" />}<div><h2 className="font-semibold text-white">{achievement.title}</h2><p className="mt-1 text-sm leading-6 text-slate-400">{achievement.description}</p><p className="mt-2 text-xs text-slate-500">{unlocked ? `达成于 ${new Date(unlocked.unlockedAt).toLocaleDateString("zh-CN")}` : "尚未达成，不设连续打卡惩罚"}</p></div></div></Card>; })}</div></AppShell>;
}
