"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Pause, Play, RefreshCw, Save, Sparkles, Square } from "lucide-react";
import { db } from "@/db/database";
import { attachAIAnalysis, createEmptyRecord, saveDailyRecord, saveDraft } from "@/db/repositories";
import { getCurriculumDay } from "@/data/curriculum";
import { todayISO } from "@/lib/date/today";
import { buildAIPayload } from "@/lib/ai/privacy";
import { createSourceHash } from "@/lib/ai/sourceHash";
import { calculateTrainingDay } from "@/lib/training/progress";
import { dailyRecordSchema } from "@/lib/validation/recordSchema";
import type { AIAnalysis, DailyRecord, StoredAIReport } from "@/types/domain";
import type { GamificationContext } from "@/types/gamification";
import { useDatabaseReady } from "@/hooks/useDatabaseReady";
import { useTrainingTimer } from "@/hooks/useTrainingTimer";
import { AppShell } from "@/components/layout/AppShell";
import { AIPreviewDrawer } from "@/components/today/AIPreviewDrawer";
import { Onboarding } from "@/components/today/Onboarding";
import { Button } from "@/components/ui/Button";
import { Card, SectionTitle } from "@/components/ui/Card";
import { Field, SelectInput, Slider, TextArea, TextInput, Toggle } from "@/components/ui/Fields";
import { useToast } from "@/components/ui/Toast";
import { GameDashboard } from "@/components/gamification/GameDashboard";
import { TrainingSubnav } from "@/components/gamification/TrainingSubnav";
import { getBossForChapter } from "@/data/bossChallenges";
import { getChapterForDay } from "@/data/storyChapters";
import { achievements } from "@/data/achievements";

const emotionTags = ["孤独", "空虚", "想念", "焦虑", "失落", "平静", "烦躁", "委屈", "羞耻", "放松", "满足", "希望"];
const bodyTags = ["胸口发紧", "呼吸变浅", "肩颈紧张", "胃部不适", "心跳加快", "身体发沉", "无明显反应"];
const timerMinutes = [5, 8, 10, 12, 15, 20, 30];

function toggleTag(list: string[], tag: string) {
  return list.includes(tag) ? list.filter((item) => item !== tag) : [...list, tag];
}

function formatRemaining(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, "0");
  const seconds = (totalSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

export function TodayClient({ view = "dashboard" }: { view?: "dashboard" | "training" }) {
  const { ready, error: dbError, retry: retryDatabase } = useDatabaseReady();
  const { showToast } = useToast();
  const date = todayISO();
  const settings = useLiveQuery(async () => (await db.settings.get("default")) ?? null, []);
  const records = useLiveQuery(() => db.dailyRecords.toArray(), [], []);
  const draft = useLiveQuery(() => db.drafts.get(date), [date]);
  const existingToday = useLiveQuery(() => db.dailyRecords.where("date").equals(date).first(), [date]);
  const gameProfile = useLiveQuery(() => db.gameProfile.get("default"), []);
  const gameProgress = useLiveQuery(() => db.gameProgress.get("default"), []);
  const recentAchievementRows = useLiveQuery(() => db.userAchievements.orderBy("unlockedAt").reverse().limit(5).toArray(), [], []);
  const [record, setRecord] = useState<DailyRecord | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [draftStatus, setDraftStatus] = useState("草稿等待输入");
  const [saving, setSaving] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [aiError, setAIError] = useState<string | null>(null);
  const [aiLoading, setAILoading] = useState(false);
  const timer = useTrainingTimer();

  const currentTrainingDay = useMemo(() => {
    if (!settings || !records) return 1;
    return calculateTrainingDay(settings, records, date);
  }, [date, records, settings]);
  const curriculum = getCurriculumDay(currentTrainingDay);

  useEffect(() => {
    if (!settings || !records) return;
    const base =
      draft?.value ??
      existingToday ??
      createEmptyRecord({
        date,
        trainingDay: currentTrainingDay,
        phase: curriculum.phase,
        curriculumTitle: curriculum.title,
        plannedMinutes: curriculum.estimatedMinutes
      });
    const id = window.setTimeout(() => setRecord(base), 0);
    return () => window.clearTimeout(id);
  }, [currentTrainingDay, curriculum.estimatedMinutes, curriculum.phase, curriculum.title, date, draft, existingToday, records, settings]);

  useEffect(() => {
    if (!record) return;
    const id = window.setTimeout(() => {
      saveDraft(record)
        .then(() => setDraftStatus(`草稿已自动保存 ${new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })}`))
        .catch(() => setDraftStatus("草稿保存失败"));
    }, 600);
    return () => window.clearTimeout(id);
  }, [record]);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (record && !record.completedAt) {
        event.preventDefault();
        event.returnValue = "草稿会保留，正式记录尚未保存。";
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [record]);

  const patch = useCallback((updater: (current: DailyRecord) => DailyRecord) => {
    setRecord((current) => (current ? updater(current) : current));
  }, []);

  async function saveCurrent(triggerAuto = true): Promise<DailyRecord | null> {
    if (!record) return null;
    setSaving(true);
    const parsed = dailyRecordSchema.safeParse({ ...record, updatedAt: new Date().toISOString() });
    if (!parsed.success) {
      setSaving(false);
      showToast("记录校验失败，请检查表单。", "error");
      return null;
    }
    const saved = await saveDailyRecord(parsed.data as DailyRecord);
    setRecord(saved);
    setSaving(false);
    showToast("今日记录已保存。", "success");
    if (triggerAuto && settings?.aiEnabled && settings.autoAnalyzeAfterSave) {
      if (settings.previewBeforeAI) {
        setPreviewOpen(true);
      } else {
        window.setTimeout(() => runAI(), 0);
      }
    }
    return saved;
  }

  const payloadRecords = useMemo(() => {
    if (!record || !records || !settings) return [];
    const savedOrCurrent = [...records.filter((item) => item.date !== record.date), record].sort((a, b) => a.date.localeCompare(b.date));
    return savedOrCurrent.slice(-settings.aiDataWindow);
  }, [record, records, settings]);

  const gamificationContext = useMemo<GamificationContext | undefined>(() => {
    if (!record || !gameProfile?.gamificationEnabled || !gameProgress) return undefined;
    const chapter = getChapterForDay(record.trainingDay);
    return {
      currentChapter: chapter.chapterNumber,
      currentTrainingDay: Math.min(60, record.trainingDay),
      cores: {
        solitude: gameProgress.solitudeCore,
        action: gameProgress.actionCore,
        emotion: gameProgress.emotionCore,
        expression: gameProgress.expressionCore,
        relationship: gameProgress.relationshipCore
      },
      currentBoss: getBossForChapter(chapter.chapterNumber).title,
      recentAchievements: recentAchievementRows
        .map((row) => achievements.find((item) => item.id === row.achievementId)?.title)
        .filter((title): title is string => Boolean(title)),
      calibrationActive: Boolean(gameProfile.calibrationEnabled)
    };
  }, [gameProfile, gameProgress, recentAchievementRows, record]);
  const aiPayload = useMemo(() => ({
    ...buildAIPayload(payloadRecords, Boolean(settings?.allowTodayFreeText)),
    gamificationContext
  }), [gamificationContext, payloadRecords, settings?.allowTodayFreeText]);

  async function runAI() {
    if (!record || !settings) return;
    if (!navigator.onLine) {
      setAIError("当前离线，AI分析需要网络。");
      return;
    }
    const saved = await saveCurrent(false);
    if (!saved) return;
    setAILoading(true);
    setAIError(null);
    try {
      const response = await fetch("/api/ai/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          records: payloadRecords.map((item) => (item.date === saved.date ? saved : item)),
          includeFreeText: settings.allowTodayFreeText,
          model: "deepseek-v4-flash",
          ...(gamificationContext ? { gamificationContext } : {})
        })
      });
      const data = (await response.json()) as { analysis?: AIAnalysis; error?: string };
      if (!response.ok || !data.analysis) throw new Error(data.error ?? "AI分析暂不可用");
      const report: StoredAIReport = {
        id: crypto.randomUUID(),
        type: "daily",
        recordId: saved.id,
        title: data.analysis.headline,
        createdAt: new Date().toISOString(),
        model: data.analysis.model,
        sourceHash: data.analysis.sourceHash || createSourceHash(payloadRecords),
        dataWindow: data.analysis.dataWindow,
        content: data.analysis,
        includesFreeText: settings.allowTodayFreeText
      };
      await attachAIAnalysis(saved, report);
      setRecord({ ...saved, aiAnalysis: data.analysis, aiAnalysisStale: false });
      setPreviewOpen(false);
      showToast("AI复盘已生成。", "success");
    } catch (err) {
      setAIError(err instanceof Error ? err.message : "AI分析暂不可用");
    } finally {
      setAILoading(false);
    }
  }

  if (dbError) return <AppShell title="本地数据连接异常"><Card><p className="text-sm leading-6 text-slate-300">{dbError}</p><Button className="mt-4 w-full" onClick={retryDatabase}><RefreshCw className="h-4 w-4" />重新连接本地数据</Button></Card></AppShell>;
  if (!ready || settings === undefined) {
    return <AppShell title="加载中"><Card className="scanline">正在启动本地数据库...</Card></AppShell>;
  }
  if (!settings) return <Onboarding />;
  if (!record) return <AppShell title="今日"><Card>正在准备今日训练...</Card></AppShell>;

  return (
    <AppShell title={view === "dashboard" && gameProfile?.gamificationEnabled ? "航行控制台" : "今日训练"} eyebrow={date}>
      {view === "training" ? <TrainingSubnav /> : null}
      {view === "dashboard" ? <GameDashboard date={date} trainingDay={record.trainingDay} curriculum={curriculum} records={records} /> : null}
      <div id="today-record" className="scroll-mt-28">
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-cyan-200">DAY {record.trainingDay}</p>
            <h2 className="mt-1 text-xl font-semibold text-white">{curriculum.title}</h2>
            <p className="mt-1 text-sm text-slate-400">{curriculum.phase} · 预计{curriculum.estimatedMinutes}分钟</p>
          </div>
          <div className="rounded-lg border border-cyan-300/20 bg-cyan-300/8 px-3 py-2 text-xs text-cyan-100">
            {record.completedAt ? "今日已保存" : "今日未正式保存"} · {record.aiAnalysis ? (record.aiAnalysisStale ? "AI已过期" : "AI最新") : "无AI报告"}
          </div>
        </div>
        <div className="mt-4 grid gap-3 text-sm leading-6 text-slate-200">
          <p><span className="text-slate-500">目标：</span>{curriculum.objective}</p>
          <p><span className="text-slate-500">操作：</span>{curriculum.instruction}</p>
          <p><span className="text-slate-500">成功标准：</span>{curriculum.successCriterion}</p>
          <p><span className="text-slate-500">反思：</span>{curriculum.reflectionPrompt}</p>
        </div>
      </Card>
      </div>

      <Card>
        <SectionTitle title="倒计时器" desc="计时使用时间戳计算，页面切换后仍会恢复状态。" />
        <div className="flex flex-wrap gap-2">
          {timerMinutes.map((minute) => (
            <button
              key={minute}
              type="button"
              onClick={() => timer.setDurationMinutes(minute)}
              className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-slate-200"
            >
              {minute}分
            </button>
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between rounded-lg border border-cyan-300/15 bg-black/24 p-4">
          <span className="font-mono text-4xl text-cyan-100">{formatRemaining(timer.remainingSeconds)}</span>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={timer.running ? timer.pause : timer.start} aria-label={timer.running ? "暂停" : "开始"}>
              {timer.running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </Button>
            <Button variant="ghost" onClick={timer.end} aria-label="结束">
              <Square className="h-4 w-4" />
            </Button>
          </div>
        </div>
        {timer.finished ? (
          <Button
            className="mt-3 w-full"
            onClick={() =>
              patch((current) => ({
                ...current,
                exposure: { ...current.exposure, done: true, actualMinutes: Math.round(timer.durationSeconds / 60) }
              }))
            }
          >
            写入实际分钟数
          </Button>
        ) : null}
      </Card>

      <Card>
        <SectionTitle title="快速打卡" desc={draftStatus} />
        <div className="space-y-4">
          <Toggle checked={record.exposure.done} onChange={(done) => patch((current) => ({ ...current, exposure: { ...current.exposure, done } }))} label="今日训练已完成" />
          <Field label="实际训练分钟数">
            <TextInput
              type="number"
              min={0}
              value={record.exposure.actualMinutes}
              onChange={(event) => patch((current) => ({ ...current, exposure: { ...current.exposure, actualMinutes: Number(event.target.value) } }))}
            />
          </Field>
          <Slider label="孤独强度：开始前" value={record.exposure.lonelinessBefore} onChange={(value) => patch((current) => ({ ...current, exposure: { ...current.exposure, lonelinessBefore: value } }))} />
          <Slider label="孤独强度：结束后" value={record.exposure.lonelinessAfter} onChange={(value) => patch((current) => ({ ...current, exposure: { ...current.exposure, lonelinessAfter: value } }))} />
          <Toggle checked={Boolean(record.independentAction.done)} onChange={(done) => patch((current) => ({ ...current, independentAction: { ...current.independentAction, done } }))} label="今日独立推进任务已完成" />
          <Slider label="最强联系冲动" value={record.regulation.contactUrgeBefore} onChange={(value) => patch((current) => ({ ...current, regulation: { ...current.regulation, contactUrgeBefore: value, contactUrgeAfter: value === null ? null : current.regulation.contactUrgeAfter } }))} />
          <Field label="成功延迟多少分钟">
            <TextInput type="number" min={0} value={record.regulation.delayedMinutes} onChange={(event) => patch((current) => ({ ...current, regulation: { ...current.regulation, delayedMinutes: Number(event.target.value) } }))} />
          </Field>
          <div className="grid gap-2">
            <Toggle checked={record.regulation.reassuranceSeekingOccurred} onChange={(value) => patch((current) => ({ ...current, regulation: { ...current.regulation, reassuranceSeekingOccurred: value } }))} label="出现寻求确认" />
            <Toggle checked={record.regulation.idealizationOccurred} onChange={(value) => patch((current) => ({ ...current, regulation: { ...current.regulation, idealizationOccurred: value } }))} label="出现理想化" />
            <Toggle checked={record.connection.checkedRepeatedly} onChange={(value) => patch((current) => ({ ...current, connection: { ...current.connection, checkedRepeatedly: value } }))} label="反复查看回应" />
          </div>
          <Slider label="情绪稳定评分" value={record.selfRatings.emotionalStability} onChange={(value) => patch((current) => ({ ...current, selfRatings: { ...current.selfRatings, emotionalStability: value } }))} />
          <Slider label="行为稳定评分" value={record.selfRatings.behavioralStability} onChange={(value) => patch((current) => ({ ...current, selfRatings: { ...current.selfRatings, behavioralStability: value } }))} />
          <Slider label="关系稳定评分" value={record.selfRatings.relationshipStability} onChange={(value) => patch((current) => ({ ...current, selfRatings: { ...current.selfRatings, relationshipStability: value } }))} />
          <Field label="一句话总结">
            <TextArea value={record.summary} onChange={(event) => patch((current) => ({ ...current, summary: event.target.value }))} />
          </Field>
        </div>
      </Card>

      <Card>
        <button className="flex min-h-11 w-full items-center justify-between text-left" onClick={() => setDetailsOpen((value) => !value)}>
          <span className="font-semibold text-white">展开详细记录</span>
          <span className="text-sm text-cyan-100">{detailsOpen ? "收起" : "展开"}</span>
        </button>
        {detailsOpen ? (
          <div className="mt-4 space-y-4">
            <TagGroup title="情绪关键词" tags={emotionTags} selected={record.exposure.emotionKeywords} onToggle={(tag) => patch((current) => ({ ...current, exposure: { ...current.exposure, emotionKeywords: toggleTag(current.exposure.emotionKeywords, tag) } }))} />
            <TagGroup title="身体感觉" tags={bodyTags} selected={record.exposure.bodySensations} onToggle={(tag) => patch((current) => ({ ...current, exposure: { ...current.exposure, bodySensations: toggleTag(current.exposure.bodySensations, tag) } }))} />
            <Slider label="第一次逃离冲动（分钟）" value={record.exposure.firstEscapeUrgeMinute} onChange={(value) => patch((current) => ({ ...current, exposure: { ...current.exposure, firstEscapeUrgeMinute: value } }))} />
            <Field label="暴露观察笔记"><TextArea value={record.exposure.notes} onChange={(event) => patch((current) => ({ ...current, exposure: { ...current.exposure, notes: event.target.value } }))} /></Field>
            <Field label="独立行动内容"><TextInput value={record.independentAction.content} onChange={(event) => patch((current) => ({ ...current, independentAction: { ...current.independentAction, content: event.target.value } }))} /></Field>
            <Toggle checked={record.connection.occurred} onChange={(value) => patch((current) => ({ ...current, connection: { ...current.connection, occurred: value } }))} label="今天发生连接行为" />
            {record.connection.occurred ? <ConnectionFields record={record} patch={patch} /> : null}
            <Field label="感受"><TextInput value={record.expression.feeling} onChange={(event) => patch((current) => ({ ...current, expression: { ...current.expression, feeling: event.target.value } }))} /></Field>
            <Field label="需要"><TextInput value={record.expression.need} onChange={(event) => patch((current) => ({ ...current, expression: { ...current.expression, need: event.target.value } }))} /></Field>
            <Field label="旧反应"><TextArea value={record.expression.oldPattern} onChange={(event) => patch((current) => ({ ...current, expression: { ...current.expression, oldPattern: event.target.value } }))} /></Field>
            <Field label="成熟表达"><TextArea value={record.expression.matureExpression} onChange={(event) => patch((current) => ({ ...current, expression: { ...current.expression, matureExpression: event.target.value } }))} /></Field>
            <Slider label="联系冲动后" value={record.regulation.contactUrgeAfter} onChange={(value) => patch((current) => ({ ...current, regulation: { ...current.regulation, contactUrgeAfter: value } }))} />
            <Toggle checked={record.regulation.delaySucceeded} onChange={(value) => patch((current) => ({ ...current, regulation: { ...current.regulation, delaySucceeded: value } }))} label="延迟成功" />
            <Toggle checked={record.regulation.boundaryKept === true} onChange={(value) => patch((current) => ({ ...current, regulation: { ...current.regulation, boundaryKept: value } }))} label="保持边界" />
          </div>
        ) : null}
      </Card>

      {record.localMetrics ? (
        <Card>
          <SectionTitle title="今日本地指标" desc="本地固定公式计算，不是医学量表。" />
          <div className="grid grid-cols-2 gap-2 text-sm">
            {Object.entries(record.localMetrics).map(([key, value]) => (
              <div key={key} className="rounded-lg border border-white/10 bg-white/[0.03] p-3">
                <p className="text-slate-400">{key}</p>
                <p className="mt-1 font-mono text-xl text-cyan-100">{value ?? "数据不足"}</p>
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      {record.aiAnalysis ? (
        <Card className={record.aiAnalysis.safety.level === "urgent" ? "border-rose-300/40" : ""}>
          <SectionTitle title="今日AI报告摘要" desc={`${record.aiAnalysis.model} · ${record.aiAnalysis.confidence} · ${record.aiAnalysis.createdAt.slice(0, 10)}`} />
          <h3 className="text-lg font-semibold text-white">{record.aiAnalysis.headline}</h3>
          <p className="mt-2 text-sm leading-6 text-slate-300">{record.aiAnalysis.briefValidation}</p>
          {record.aiAnalysis.safety.level === "urgent" ? (
            <p className="mt-3 rounded-lg border border-rose-300/30 bg-rose-400/10 p-3 text-sm text-rose-100">{record.aiAnalysis.safety.message}</p>
          ) : null}
        </Card>
      ) : null}

      <div className="fixed inset-x-0 bottom-[calc(66px+env(safe-area-inset-bottom))] z-20 mx-auto grid max-w-md grid-cols-2 gap-2 px-4 md:sticky md:bottom-4 md:px-0">
        <Button onClick={() => saveCurrent()} disabled={saving}>
          <Save className="h-4 w-4" /> {saving ? "保存中" : "保存记录"}
        </Button>
        <Button variant="secondary" onClick={() => setPreviewOpen(true)} disabled={aiLoading || !settings.aiEnabled}>
          <Sparkles className="h-4 w-4" /> AI分析
        </Button>
      </div>
      {!settings.aiEnabled ? <p className="px-1 text-xs text-slate-500">AI分析默认关闭，可在设置中启用；本地记录功能不受影响。</p> : null}

      <AIPreviewDrawer open={previewOpen} payload={aiPayload} loading={aiLoading} error={aiError} onClose={() => setPreviewOpen(false)} onConfirm={runAI} />
    </AppShell>
  );
}

function TagGroup({ title, tags, selected, onToggle }: { title: string; tags: string[]; selected: string[]; onToggle: (tag: string) => void }) {
  const [custom, setCustom] = useState("");
  return (
    <div>
      <p className="mb-2 text-sm font-medium text-slate-200">{title}</p>
      <div className="flex flex-wrap gap-2">
        {tags.map((tag) => (
          <button key={tag} type="button" onClick={() => onToggle(tag)} className={`rounded-lg border px-3 py-2 text-sm ${selected.includes(tag) ? "border-cyan-300/50 bg-cyan-300/12 text-cyan-50" : "border-white/10 bg-white/[0.03] text-slate-300"}`}>
            {tag}
          </button>
        ))}
      </div>
      <div className="mt-2 flex gap-2">
        <TextInput value={custom} onChange={(event) => setCustom(event.target.value)} placeholder="自定义标签" />
        <Button variant="ghost" onClick={() => { if (custom.trim()) onToggle(custom.trim()); setCustom(""); }}>添加</Button>
      </div>
    </div>
  );
}

function ConnectionFields({ record, patch }: { record: DailyRecord; patch: (updater: (current: DailyRecord) => DailyRecord) => void }) {
  return (
    <div className="space-y-4">
      <Field label="连接类型">
        <SelectInput value={record.connection.type} onChange={(event) => patch((current) => ({ ...current, connection: { ...current.connection, type: event.target.value as DailyRecord["connection"]["type"] } }))}>
          <option value="">未选择</option><option value="greeting">问候</option><option value="chat">聊天</option><option value="offline">线下</option><option value="request">请求</option><option value="sharing">分享</option><option value="venting">倾诉</option><option value="other">其他</option>
        </SelectInput>
      </Field>
      <Field label="连接目的">
        <SelectInput value={record.connection.purpose} onChange={(event) => patch((current) => ({ ...current, connection: { ...current.connection, purpose: event.target.value as DailyRecord["connection"]["purpose"] } }))}>
          <option value="">未选择</option><option value="connection">连接</option><option value="care">关心</option><option value="sharing">分享</option><option value="collaboration">协作</option><option value="venting">倾诉</option><option value="reassurance">寻求确认</option>
        </SelectInput>
      </Field>
      <Field label="关系类别">
        <SelectInput value={record.connection.relationshipCategory} onChange={(event) => patch((current) => ({ ...current, connection: { ...current.connection, relationshipCategory: event.target.value as DailyRecord["connection"]["relationshipCategory"] } }))}>
          <option value="">未选择</option><option value="friend">朋友</option><option value="colleague">同事</option><option value="family">家人</option><option value="romantic_interest">暧昧/兴趣对象</option><option value="partner">伴侣</option><option value="other">其他</option>
        </SelectInput>
      </Field>
      <Slider label="回应依赖" value={record.connection.responseDependence} onChange={(value) => patch((current) => ({ ...current, connection: { ...current.connection, responseDependence: value } }))} />
      <Toggle checked={record.connection.sentFollowUpFromAnxiety} onChange={(value) => patch((current) => ({ ...current, connection: { ...current.connection, sentFollowUpFromAnxiety: value } }))} label="因焦虑追发消息" />
      <Field label="连接观察"><TextArea value={record.connection.notes} onChange={(event) => patch((current) => ({ ...current, connection: { ...current.connection, notes: event.target.value } }))} /></Field>
    </div>
  );
}
