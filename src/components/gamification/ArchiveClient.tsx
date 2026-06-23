"use client";

import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { Award, BookOpenText, ScanFace, Telescope } from "lucide-react";
import { db } from "@/db/database";
import { getProgressionLevel } from "@/data/progressionLevels";
import { collectProgressionEvidence, getLevelStatus } from "@/lib/gamification/progression";
import { useDatabaseReady } from "@/hooks/useDatabaseReady";
import { AppShell } from "@/components/layout/AppShell";
import { ArchiveSubnav } from "@/components/gamification/ArchiveSubnav";
import { CoreRadar } from "@/components/gamification/CoreRadar";
import { LevelBadge } from "@/components/gamification/LevelBadge";
import { RewardSummary } from "@/components/gamification/RewardSummary";
import { Card, SectionTitle } from "@/components/ui/Card";
import { DatabaseErrorCard } from "@/components/ui/DatabaseErrorCard";

export function ArchiveClient() {
  const { ready, error, retry } = useDatabaseReady();
  const profile = useLiveQuery(() => db.gameProfile.get("default"), []);
  const progress = useLiveQuery(() => db.gameProgress.get("default"), []);
  const records = useLiveQuery(() => db.dailyRecords.toArray(), [], []);
  const bosses = useLiveQuery(() => db.bossAttempts.toArray(), [], []);
  const calibrations = useLiveQuery(() => db.relationshipCalibrations.toArray(), [], []);
  const unlocked = useLiveQuery(() => db.userAchievements.count(), [], 0);
  if (error) return <AppShell title="档案"><DatabaseErrorCard message={error} onRetry={retry} /></AppShell>;
  if (!ready || !profile || !progress) return <AppShell title="档案"><Card>正在读取本地档案...</Card></AppShell>;
  const evidence = collectProgressionEvidence(records, bosses, calibrations);
  const next = getProgressionLevel(Math.min(5, progress.level + 1));
  const status = getLevelStatus(next.level, evidence);
  return (
    <AppShell title="夜航档案">
      <ArchiveSubnav calibrationEnabled={profile.calibrationEnabled} />
      <Card><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-sm text-slate-400">{profile.codename}</p><h2 className="mt-1 text-xl font-semibold text-white">训练能力档案</h2></div><LevelBadge level={progress.level} title={progress.levelTitle} /></div><CoreRadar progress={progress} /><p className="text-xs leading-5 text-slate-500">五核由本地真实记录计算，不是医学量表，也不用于给任何人分类。</p></Card>
      <Card><SectionTitle title={progress.level >= 5 ? "等级条件已完成" : `下一等级 · ${status.title}`} desc="中断训练不会清零或降级。" /><div className="space-y-2">{status.conditions.map((condition) => <div key={condition.label} className="flex items-center justify-between gap-3 rounded-lg border border-white/10 px-3 py-2 text-sm"><span className="text-slate-300">{condition.label}</span><span className={condition.met ? "text-emerald-200" : "text-slate-500"}>{condition.met ? "已满足" : "继续积累"}</span></div>)}</div></Card>
      <Card><SectionTitle title="成长资源" desc="资源与能力分数分开结算。" /><RewardSummary progress={progress} /></Card>
      <div className="grid gap-3 md:grid-cols-3"><ArchiveLink href="/achievements" icon={Award} title={`${unlocked}/15 成就`} desc="查看首次达成日期" /><ArchiveLink href="/archetypes" icon={ScanFace} title="关系原型" desc="探索相处需要与限制" /><ArchiveLink href="/story" icon={BookOpenText} title="剧情档案" desc="回看八章夜航主线" />{profile.calibrationEnabled ? <ArchiveLink href="/calibration" icon={Telescope} title="现实校准舱" desc="区分事实、投射与互惠" /> : null}</div>
    </AppShell>
  );
}

function ArchiveLink({ href, icon: Icon, title, desc }: { href: string; icon: typeof Award; title: string; desc: string }) {
  return <Link href={href} className="neon-card flex min-h-28 items-start gap-3 rounded-lg p-4"><Icon className="h-5 w-5 shrink-0 text-cyan-200" /><span><strong className="block text-sm text-white">{title}</strong><span className="mt-1 block text-xs leading-5 text-slate-400">{desc}</span></span></Link>;
}
