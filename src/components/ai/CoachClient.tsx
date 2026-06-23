"use client";

import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { MessageSquare, Sparkles, Trash2 } from "lucide-react";
import { db } from "@/db/database";
import { buildAIPayload } from "@/lib/ai/privacy";
import { createSourceHash } from "@/lib/ai/sourceHash";
import type { CoachMessage, PeriodReport, StoredAIReport } from "@/types/domain";
import { useDatabaseReady } from "@/hooks/useDatabaseReady";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { Card, SectionTitle } from "@/components/ui/Card";
import { Field, SelectInput, TextArea } from "@/components/ui/Fields";
import { useToast } from "@/components/ui/Toast";
import { getChapterForDay } from "@/data/storyChapters";
import { getBossForChapter } from "@/data/bossChallenges";
import { achievements } from "@/data/achievements";
import { DatabaseErrorCard } from "@/components/ui/DatabaseErrorCard";

export function CoachClient() {
  const { ready, error, retry } = useDatabaseReady();
  const { showToast } = useToast();
  const records = useLiveQuery(() => db.dailyRecords.orderBy("date").toArray(), []);
  const reports = useLiveQuery(() => db.aiReports.orderBy("createdAt").reverse().toArray(), []);
  const messages = useLiveQuery(() => db.coachMessages.orderBy("createdAt").reverse().limit(6).toArray(), []);
  const settings = useLiveQuery(() => db.settings.get("default"), []);
  const gameProfile = useLiveQuery(() => db.gameProfile.get("default"), []);
  const gameProgress = useLiveQuery(() => db.gameProgress.get("default"), []);
  const recentAchievementRows = useLiveQuery(() => db.userAchievements.orderBy("unlockedAt").reverse().limit(5).toArray(), [], []);
  const [reportType, setReportType] = useState("7");
  const [loading, setLoading] = useState(false);
  const [question, setQuestion] = useState("");

  const latestDaily = useMemo(() => reports?.find((report) => report.type === "daily"), [reports]);
  const latestPeriod = useMemo(() => reports?.find((report) => report.type === "period"), [reports]);

  async function generatePeriodReport() {
    if (!records || !settings) return;
    if (!navigator.onLine) {
      showToast("当前离线，周期报告需要网络。", "error");
      return;
    }
    const count = reportType === "phase30" ? 30 : reportType === "full60" ? 60 : Number(reportType);
    const scoped = records.slice(-count);
    if (!scoped.length) {
      showToast("暂无正式记录。", "error");
      return;
    }
    setLoading(true);
    const trainingDay = Math.min(60, scoped.at(-1)?.trainingDay ?? 1);
    const chapter = getChapterForDay(trainingDay);
    const gamificationContext = gameProfile?.gamificationEnabled && gameProgress ? {
      currentChapter: chapter.chapterNumber,
      currentTrainingDay: trainingDay,
      cores: { solitude: gameProgress.solitudeCore, action: gameProgress.actionCore, emotion: gameProgress.emotionCore, expression: gameProgress.expressionCore, relationship: gameProgress.relationshipCore },
      currentBoss: getBossForChapter(chapter.chapterNumber).title,
      recentAchievements: recentAchievementRows.map((row) => achievements.find((item) => item.id === row.achievementId)?.title).filter((title): title is string => Boolean(title)),
      calibrationActive: Boolean(gameProfile.calibrationEnabled)
    } : undefined;
    try {
      const response = await fetch("/api/ai/weekly-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          records: scoped,
          includeFreeText: settings.allowRecentFreeText,
          model: settings.weeklyReportModel,
          reportType,
          gamificationContext
        })
      });
      const data = (await response.json()) as { report?: PeriodReport; error?: string };
      if (!response.ok || !data.report) throw new Error(data.error ?? "周期报告生成失败");
      const report: StoredAIReport = {
        id: crypto.randomUUID(),
        type: "period",
        title: data.report.nextFocus,
        createdAt: new Date().toISOString(),
        model: data.report.model,
        sourceHash: data.report.sourceHash || createSourceHash({ scoped, reportType }),
        dataWindow: {
          startDate: data.report.dateRange.startDate,
          endDate: data.report.dateRange.endDate,
          recordCount: data.report.sampleSize
        },
        content: data.report,
        includesFreeText: settings.allowRecentFreeText
      };
      await db.aiReports.put(report);
      showToast("周期报告已保存。", "success");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "周期报告生成失败", "error");
    } finally {
      setLoading(false);
    }
  }

  async function saveQuestion() {
    if (!question.trim()) return;
    if (!navigator.onLine) {
      showToast("当前离线，追问需要网络。", "error");
      return;
    }
    const text = question.slice(0, 500);
    const report = latestDaily ?? latestPeriod;
    const user: CoachMessage = { id: crypto.randomUUID(), role: "user", text, createdAt: new Date().toISOString(), reportId: report?.id };
    await db.coachMessages.put(user);
    try {
      const payload = records ? buildAIPayload(records.slice(-3), false) : null;
      const response = await fetch("/api/ai/follow-up", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: text,
          report: report?.content,
          recordSummary: payload
        })
      });
      const data = (await response.json()) as { reply?: string; error?: string };
      if (!response.ok || !data.reply) throw new Error(data.error ?? "追问暂不可用");
      await db.coachMessages.put({
        id: crypto.randomUUID(),
        role: "assistant",
        text: data.reply.slice(0, 600),
        createdAt: new Date().toISOString(),
        reportId: report?.id
      });
      setQuestion("");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "追问暂不可用", "error");
    }
  }

  if (error) return <AppShell title="AI陪练"><DatabaseErrorCard message={error} onRetry={retry} /></AppShell>;
  if (!ready || !records || !reports) {
    return <AppShell title="AI陪练"><Card>正在读取本地AI报告...</Card></AppShell>;
  }

  return (
    <AppShell title="AI陪练报告">
      <Card>
        <SectionTitle title="使用边界" desc="AI是结构化复盘工具，不是心理医生，也不是唯一陪伴来源。没有API Key时，本地记录仍完整可用。" />
      </Card>

      {latestDaily ? <ReportCard report={latestDaily} /> : <Card>暂无今日AI报告。请在今日页保存记录后手动生成AI复盘。</Card>}

      {latestPeriod ? <ReportCard report={latestPeriod} /> : null}

      <Card>
        <SectionTitle title="手动生成周期报告" desc="报告只保存在本机IndexedDB，不上传服务端持久化。" />
        <div className="grid gap-3">
          <Field label="报告类型">
            <SelectInput value={reportType} onChange={(event) => setReportType(event.target.value)}>
              <option value="7">7条记录报告</option>
              <option value="14">14条记录报告</option>
              <option value="30">30条记录报告</option>
              <option value="phase30">第一阶段30天总结</option>
              <option value="full60">完整60天总结</option>
            </SelectInput>
          </Field>
          <Button onClick={generatePeriodReport} disabled={loading || !settings?.aiEnabled}>
            <Sparkles className="h-4 w-4" /> {loading ? "生成中..." : "生成周期报告"}
          </Button>
        </div>
      </Card>

      <Card>
        <SectionTitle title="针对当前报告追问" desc="最多500字，仅保留最近6轮本地记录，不默认携带全部历史。" />
        <Field label="追问内容">
          <TextArea value={question} maxLength={500} onChange={(event) => setQuestion(event.target.value)} />
        </Field>
        <Button className="mt-3 w-full" variant="secondary" onClick={saveQuestion}>
          <MessageSquare className="h-4 w-4" /> 保存追问
        </Button>
        {messages?.length ? (
          <div className="mt-4 space-y-2">
            {messages.map((message) => (
              <div key={message.id} className="rounded-lg border border-white/10 bg-white/[0.03] p-3 text-sm text-slate-300">
                <p className="mb-1 text-xs text-cyan-200">{message.role === "user" ? "你" : "AI陪练"} · {new Date(message.createdAt).toLocaleString("zh-CN")}</p>
                {message.text}
              </div>
            ))}
            <Button variant="danger" onClick={() => db.coachMessages.clear()}><Trash2 className="h-4 w-4" /> 清空本地陪练对话</Button>
          </div>
        ) : null}
      </Card>
    </AppShell>
  );
}

function ReportCard({ report }: { report: StoredAIReport }) {
  const content = report.content;
  if ("headline" in content) {
    return (
      <Card>
        <SectionTitle title="今日AI报告" desc={`${report.model} · ${report.dataWindow.startDate} 至 ${report.dataWindow.endDate} · ${content.confidence}`} />
        <h2 className="text-lg font-semibold text-white">{content.headline}</h2>
        <p className="mt-2 text-sm leading-6 text-slate-300">{content.briefValidation}</p>
        <div className="mt-3 grid gap-2 text-sm text-slate-300">
          <p>行为倾向：{content.tendency}</p>
          <p>本周重点：{content.weeklyFocus}</p>
          <p>反思问题：{content.reflectionQuestion}</p>
        </div>
      </Card>
    );
  }
  return (
    <Card>
      <SectionTitle title="最近一次周期报告" desc={`${report.model} · 样本量 ${content.sampleSize} · ${content.confidence}`} />
      <h2 className="text-lg font-semibold text-white">{content.nextFocus}</h2>
      <div className="mt-3 grid gap-2 text-sm leading-6 text-slate-300">
        <p>完成情况：{content.completion}</p>
        <p>缺失天数：{content.missingDays}</p>
        <p>最明显变化：{content.strongestChange}</p>
        <p>数据局限：{content.dataLimitations.join("；") || "未记录"}</p>
      </div>
    </Card>
  );
}
