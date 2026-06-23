"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Activity, ArrowDown, BrainCircuit, CircleGauge, Info, RadioTower, Route } from "lucide-react";
import { achievements } from "@/data/achievements";
import { getBossForChapter } from "@/data/bossChallenges";
import { randomEvents } from "@/data/randomEvents";
import { getChapterForDay } from "@/data/storyChapters";
import { db } from "@/db/database";
import { selectDailyEvent } from "@/lib/gamification/randomEvents";
import type { CurriculumDay, DailyRecord } from "@/types/domain";
import { AchievementToast } from "@/components/gamification/AchievementToast";
import { BossCard } from "@/components/gamification/BossCard";
import { CoreProgressBars } from "@/components/gamification/CoreProgressBars";
import { LevelBadge } from "@/components/gamification/LevelBadge";
import { RandomEventCard } from "@/components/gamification/RandomEventCard";
import { RewardSummary } from "@/components/gamification/RewardSummary";
import { ToolEquipmentBar } from "@/components/gamification/ToolEquipmentBar";
import { Button } from "@/components/ui/Button";
import { Card, SectionTitle } from "@/components/ui/Card";

export function GameDashboard({ date, trainingDay, curriculum, records }: { date: string; trainingDay: number; curriculum: CurriculumDay; records: DailyRecord[] }) {
  const profile = useLiveQuery(() => db.gameProfile.get("default"), []);
  const progress = useLiveQuery(() => db.gameProgress.get("default"), []);
  const eventHistory = useLiveQuery(() => db.randomEventHistory.orderBy("date").toArray(), [], []);
  const bossAttempts = useLiveQuery(() => db.bossAttempts.toArray(), [], []);
  const achievementUnlocks = useLiveQuery(() => db.userAchievements.orderBy("unlockedAt").reverse().toArray(), [], []);
  const chapter = getChapterForDay(trainingDay);
  const event = useMemo(() => selectDailyEvent(randomEvents, eventHistory, date, trainingDay), [date, eventHistory, trainingDay]);
  const todayEventHistory = eventHistory.find((item) => item.date === date);
  const boss = getBossForChapter(chapter.chapterNumber);
  const bossCompleted = bossAttempts.some((attempt) => attempt.bossId === boss.id && attempt.status === "completed");
  const latestRecord = [...records].sort((a, b) => b.date.localeCompare(a.date))[0];
  const urgent = latestRecord?.aiAnalysis?.safety.level === "urgent";
  const unseen = profile?.achievementPopupEnabled ? achievementUnlocks.find((item) => !item.popupSeenAt) : undefined;
  const unseenDefinition = achievements.find((item) => item.id === unseen?.achievementId);

  if (!profile || !progress) return <Card className="scanline">正在同步夜航档案...</Card>;
  if (!profile.gamificationEnabled) return null;

  return (
    <>
      <Card className="overflow-hidden border-cyan-300/30">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0"><p className="font-mono text-xs text-cyan-200">NEON BOND · 夜航关系学院</p><h2 className="mt-2 truncate text-2xl font-semibold text-white">{profile.codename}</h2><p className="mt-1 text-sm text-slate-400">Day {trainingDay} · {chapter.title} · {chapter.academy.join(" / ")}</p></div>
          <div className="grid h-14 w-14 shrink-0 place-items-center rounded-full border border-cyan-200/30 bg-cyan-300/10"><RadioTower className="h-6 w-6 text-cyan-100" /></div>
        </div>
        <div className="mt-4"><LevelBadge level={progress.level} title={progress.levelTitle} /></div>
      </Card>

      <Card>
        <div className="flex items-start justify-between gap-4"><SectionTitle title="稳定亲密关系准备度" desc={`最近有效样本 ${progress.sampleSize} 条`} /><span className="font-mono text-3xl text-cyan-100">{progress.relationshipReadiness ?? "--"}</span></div>
        <CoreProgressBars progress={progress} />
        <p className="mt-4 flex gap-2 text-xs leading-5 text-slate-500"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />关系准备度反映当前训练覆盖度和行为能力，不代表任何特定对象会接受你，也不代表关系结果。</p>
      </Card>

      <Card>
        <SectionTitle title="今日主线任务" desc={`${chapter.title} · ${chapter.academy.join(" / ")}`} />
        {profile.storyEnabled ? <p className="mb-4 border-l-2 pl-3 text-sm leading-6 text-slate-300" style={{ borderColor: chapter.themeColor }}>{chapter.intro}</p> : null}
        <div className="rounded-lg border border-white/10 bg-black/20 p-3"><p className="font-semibold text-white">{curriculum.title}</p><p className="mt-1 text-sm text-slate-400">预计 {curriculum.estimatedMinutes} 分钟 · {curriculum.successCriterion}</p></div>
        <Button className="mt-4 w-full" onClick={() => document.querySelector("#today-record")?.scrollIntoView({ behavior: profile.motionMode === "reduced" ? "auto" : "smooth" })}><ArrowDown className="h-4 w-4" />开始今日训练</Button>
      </Card>

      {profile.randomEventsEnabled && event ? <RandomEventCard event={event} date={date} trainingDay={trainingDay} history={todayEventHistory} /> : null}

      {urgent ? <Card className="border-rose-300/40"><SectionTitle title="现实安全支持优先" desc="当前暂停阶段挑战与普通奖励提示。" /><p className="text-sm leading-6 text-rose-100">{latestRecord.aiAnalysis?.safety.message || "请立即联系当地紧急服务、身边可信任的人或专业危机支持。"}</p></Card> : <BossCard boss={boss} completed={bossCompleted} />}

      <Card><SectionTitle title="快捷装备" desc="工具只帮助你组织行为，不替你决定关系结果。" /><ToolEquipmentBar /></Card>

      <Card><SectionTitle title="航行资源" desc="资源用于成长反馈，不与付费、抽奖或人物解锁挂钩。" /><RewardSummary progress={progress} /></Card>

      {latestRecord?.aiAnalysis ? <Card><SectionTitle title="AI陪练摘要" desc="完整报告在AI陪练页查看。" /><div className="grid gap-3 text-sm leading-6 text-slate-300"><p className="flex gap-2"><BrainCircuit className="mt-1 h-4 w-4 shrink-0 text-cyan-200" />{latestRecord.aiAnalysis.headline}</p>{latestRecord.aiAnalysis.progressSignals[0] ? <p className="flex gap-2"><Activity className="mt-1 h-4 w-4 shrink-0 text-emerald-200" />进步：{latestRecord.aiAnalysis.progressSignals[0]}</p> : null}{latestRecord.aiAnalysis.attentionSignals[0] ? <p className="flex gap-2"><CircleGauge className="mt-1 h-4 w-4 shrink-0 text-orange-200" />留意：{latestRecord.aiAnalysis.attentionSignals[0]}</p> : null}{latestRecord.aiAnalysis.actions[0] ? <p className="flex gap-2"><Route className="mt-1 h-4 w-4 shrink-0 text-purple-200" />今日行动：{latestRecord.aiAnalysis.actions[0].title}</p> : null}</div><Link href="/coach" className="mt-4 inline-flex min-h-11 items-center text-sm text-cyan-100">进入AI陪练</Link></Card> : null}

      {unseen && unseenDefinition && !urgent ? <AchievementToast unlock={unseen} achievement={unseenDefinition} /> : null}
    </>
  );
}
