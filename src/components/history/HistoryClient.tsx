"use client";

import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Calendar, Edit3, RotateCcw, Trash2 } from "lucide-react";
import { db } from "@/db/database";
import { deleteDailyRecord, saveDailyRecord } from "@/db/repositories";
import type { DailyRecord } from "@/types/domain";
import { useDatabaseReady } from "@/hooks/useDatabaseReady";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { Card, SectionTitle } from "@/components/ui/Card";
import { Field, SelectInput, TextArea, TextInput, Toggle } from "@/components/ui/Fields";
import { useToast } from "@/components/ui/Toast";
import { TrainingSubnav } from "@/components/gamification/TrainingSubnav";
import { DatabaseErrorCard } from "@/components/ui/DatabaseErrorCard";

type DeletedState = { record: DailyRecord; timeoutId: number } | null;

export function HistoryClient() {
  const { ready, error, retry } = useDatabaseReady();
  const { showToast } = useToast();
  const records = useLiveQuery(() => db.dailyRecords.toArray(), []);
  const [view, setView] = useState<"list" | "calendar">("list");
  const [sort, setSort] = useState<"desc" | "asc">("desc");
  const [phase, setPhase] = useState("");
  const [completed, setCompleted] = useState("");
  const [aiFilter, setAIFilter] = useState("");
  const [keyword, setKeyword] = useState("");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<DailyRecord | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<DailyRecord | null>(null);
  const [deleted, setDeleted] = useState<DeletedState>(null);

  const filtered = useMemo(() => {
    const source = records ?? [];
    return source
      .filter((record) => !phase || record.phase === phase)
      .filter((record) => !completed || (completed === "done" ? Boolean(record.completedAt) : !record.completedAt))
      .filter((record) => !aiFilter || (aiFilter === "has" ? Boolean(record.aiAnalysis) : !record.aiAnalysis))
      .filter((record) => !keyword || record.exposure.emotionKeywords.includes(keyword))
      .filter((record) => {
        if (!search.trim()) return true;
        const text = `${record.summary} ${record.exposure.notes} ${record.connection.notes} ${record.independentAction.content}`;
        return text.toLowerCase().includes(search.trim().toLowerCase());
      })
      .sort((a, b) => (sort === "desc" ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)));
  }, [aiFilter, completed, keyword, phase, records, search, sort]);

  const phases = useMemo(() => [...new Set((records ?? []).map((record) => record.phase))], [records]);
  const keywords = useMemo(() => [...new Set((records ?? []).flatMap((record) => record.exposure.emotionKeywords))], [records]);

  async function deleteRecord(record: DailyRecord) {
    await deleteDailyRecord(record.id);
    await db.aiReports.where("recordId").equals(record.id).delete();
    const timeoutId = window.setTimeout(() => setDeleted(null), 8000);
    setDeleted({ record, timeoutId });
    setConfirmDelete(null);
    showToast("记录已删除，可在8秒内撤销。", "info");
  }

  async function undoDelete() {
    if (!deleted) return;
    window.clearTimeout(deleted.timeoutId);
    await db.dailyRecords.put(deleted.record);
    await saveDailyRecord(deleted.record);
    setDeleted(null);
    showToast("已恢复最近删除。", "success");
  }

  async function saveEdit() {
    if (!editing) return;
    await saveDailyRecord(editing);
    setEditing(null);
    showToast("历史记录已更新。", "success");
  }

  if (error) return <AppShell title="历史"><DatabaseErrorCard message={error} onRetry={retry} /></AppShell>;
  if (!ready || !records) {
    return <AppShell title="历史"><Card>正在读取本地记录...</Card></AppShell>;
  }

  return (
    <AppShell title="历史记录">
      <TrainingSubnav />
      <Card>
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="搜索总结和笔记">
            <TextInput value={search} onChange={(event) => setSearch(event.target.value)} placeholder="输入关键词" />
          </Field>
          <Field label="排序">
            <SelectInput value={sort} onChange={(event) => setSort(event.target.value as "asc" | "desc")}>
              <option value="desc">日期倒序</option>
              <option value="asc">日期正序</option>
            </SelectInput>
          </Field>
          <Field label="训练阶段">
            <SelectInput value={phase} onChange={(event) => setPhase(event.target.value)}>
              <option value="">全部阶段</option>
              {phases.map((item) => <option key={item} value={item}>{item}</option>)}
            </SelectInput>
          </Field>
          <Field label="情绪关键词">
            <SelectInput value={keyword} onChange={(event) => setKeyword(event.target.value)}>
              <option value="">全部关键词</option>
              {keywords.map((item) => <option key={item} value={item}>{item}</option>)}
            </SelectInput>
          </Field>
          <Field label="完成状态">
            <SelectInput value={completed} onChange={(event) => setCompleted(event.target.value)}>
              <option value="">全部</option>
              <option value="done">已完成</option>
              <option value="todo">未完成</option>
            </SelectInput>
          </Field>
          <Field label="AI分析">
            <SelectInput value={aiFilter} onChange={(event) => setAIFilter(event.target.value)}>
              <option value="">全部</option>
              <option value="has">存在AI分析</option>
              <option value="none">无AI分析</option>
            </SelectInput>
          </Field>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button variant={view === "list" ? "primary" : "ghost"} onClick={() => setView("list")}>列表视图</Button>
          <Button variant={view === "calendar" ? "primary" : "ghost"} onClick={() => setView("calendar")}><Calendar className="h-4 w-4" /> 日历视图</Button>
        </div>
      </Card>

      {deleted ? (
        <Card className="border-orange-300/30">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-orange-100">最近删除：{deleted.record.date}</p>
            <Button variant="secondary" onClick={undoDelete}><RotateCcw className="h-4 w-4" /> 撤销</Button>
          </div>
        </Card>
      ) : null}

      {view === "calendar" ? <CalendarView records={filtered} /> : null}

      <div className="space-y-3">
        {filtered.map((record) => (
          <Card key={record.id}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-xs text-cyan-200">{record.date} · Day {record.trainingDay}</p>
                <h2 className="mt-1 text-lg font-semibold text-white">{record.curriculumTitle}</h2>
                <p className="mt-1 text-sm text-slate-400">{record.phase} · {record.completedAt ? "已完成" : "未完成"} · {record.aiAnalysis ? (record.aiAnalysisStale ? "AI过期" : "有AI") : "无AI"}</p>
              </div>
              <div className="flex gap-2">
                <Button variant="ghost" onClick={() => setEditing(record)} aria-label="编辑"><Edit3 className="h-4 w-4" /></Button>
                <Button variant="danger" onClick={() => setConfirmDelete(record)} aria-label="删除"><Trash2 className="h-4 w-4" /></Button>
              </div>
            </div>
            <details className="mt-3">
              <summary className="cursor-pointer text-sm text-cyan-100">查看详情</summary>
              <div className="mt-3 grid gap-2 text-sm leading-6 text-slate-300">
                <p>总结：{record.summary || "未记录"}</p>
                <p>孤独：{record.exposure.lonelinessBefore ?? "未填"} → {record.exposure.lonelinessAfter ?? "未填"}</p>
                <p>实际分钟：{record.exposure.actualMinutes}</p>
                <p>本地指标：{JSON.stringify(record.localMetrics ?? {})}</p>
                {record.aiAnalysis ? <p>AI：{record.aiAnalysis.headline} · {record.aiAnalysis.model} · {record.aiAnalysis.createdAt}</p> : null}
              </div>
            </details>
          </Card>
        ))}
        {!filtered.length ? <Card>没有符合条件的记录。</Card> : null}
      </div>

      {editing ? (
        <div className="fixed inset-0 z-40 flex items-end bg-black/60 md:items-center md:justify-center">
          <Card className="max-h-[88vh] w-full overflow-auto rounded-b-none md:max-w-xl md:rounded-lg">
            <SectionTitle title={`编辑 ${editing.date}`} desc="修改后会重新计算本地指标；已有AI报告会按sourceHash标记过期。" />
            <div className="space-y-4">
              <Toggle checked={editing.exposure.done} onChange={(value) => setEditing({ ...editing, exposure: { ...editing.exposure, done: value } })} label="训练完成" />
              <Field label="实际分钟"><TextInput type="number" value={editing.exposure.actualMinutes} onChange={(event) => setEditing({ ...editing, exposure: { ...editing.exposure, actualMinutes: Number(event.target.value) } })} /></Field>
              <Field label="一句话总结"><TextArea value={editing.summary} onChange={(event) => setEditing({ ...editing, summary: event.target.value })} /></Field>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="ghost" onClick={() => setEditing(null)}>取消</Button>
                <Button onClick={saveEdit}>保存编辑</Button>
              </div>
            </div>
          </Card>
        </div>
      ) : null}

      {confirmDelete ? (
        <div className="fixed inset-0 z-40 flex items-end bg-black/60 md:items-center md:justify-center">
          <Card className="w-full rounded-b-none md:max-w-md md:rounded-lg">
            <SectionTitle title="确认删除记录" desc={`将删除 ${confirmDelete.date} 及其关联AI报告，删除后8秒内可以撤销。`} />
            <div className="grid grid-cols-2 gap-2">
              <Button variant="ghost" onClick={() => setConfirmDelete(null)}>取消</Button>
              <Button variant="danger" onClick={() => deleteRecord(confirmDelete)}>删除</Button>
            </div>
          </Card>
        </div>
      ) : null}
    </AppShell>
  );
}

function CalendarView({ records }: { records: DailyRecord[] }) {
  const byDate = new Map(records.map((record) => [record.date, record]));
  const days = Array.from({ length: 31 }, (_, index) => String(index + 1).padStart(2, "0"));
  const prefix = records[0]?.date.slice(0, 8) ?? new Date().toISOString().slice(0, 8);
  return (
    <Card>
      <SectionTitle title="日历视图" desc="有记录的日期会点亮，不强调连续打卡。" />
      <div className="grid grid-cols-7 gap-2">
        {days.map((day) => {
          const record = byDate.get(`${prefix}${day}`);
          return (
            <div key={day} className={`aspect-square rounded-lg border p-2 text-xs ${record ? "border-cyan-300/40 bg-cyan-300/12 text-cyan-50" : "border-white/10 bg-white/[0.03] text-slate-500"}`}>
              {Number(day)}
            </div>
          );
        })}
      </div>
    </Card>
  );
}
