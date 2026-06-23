"use client";

import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/db/database";
import { dependencyActivationLabel } from "@/lib/scoring/dependencyActivation";
import type { DailyRecord } from "@/types/domain";
import { useDatabaseReady } from "@/hooks/useDatabaseReady";
import { AppShell } from "@/components/layout/AppShell";
import { TrendChart } from "@/components/charts/TrendChart";
import { Card, SectionTitle } from "@/components/ui/Card";
import { SelectInput, Field } from "@/components/ui/Fields";
import { TrainingSubnav } from "@/components/gamification/TrainingSubnav";
import { DatabaseErrorCard } from "@/components/ui/DatabaseErrorCard";

function avg(values: Array<number | null | undefined>): number | null {
  const clean = values.filter((value): value is number => typeof value === "number");
  if (!clean.length) return null;
  return Math.round((clean.reduce((sum, value) => sum + value, 0) / clean.length) * 10) / 10;
}

function rate(values: boolean[]): number | null {
  if (!values.length) return null;
  return Math.round((values.filter(Boolean).length / values.length) * 100);
}

export function TrendsClient() {
  const { ready, error, retry } = useDatabaseReady();
  const records = useLiveQuery(() => db.dailyRecords.orderBy("date").toArray(), []);
  const [windowSize, setWindowSize] = useState("7");

  const scoped = useMemo(() => {
    const source = records ?? [];
    if (windowSize === "all") return source;
    return source.slice(-Number(windowSize));
  }, [records, windowSize]);

  const chartData = useMemo(
    () =>
      scoped.map((record) => ({
        date: record.date.slice(5),
        before: record.exposure.lonelinessBefore,
        after: record.exposure.lonelinessAfter,
        emotional: record.selfRatings.emotionalStability,
        behavioral: record.selfRatings.behavioralStability,
        relationship: record.selfRatings.relationshipStability,
        dependency:
          typeof record.localMetrics?.dependencyActivationIndex === "number"
            ? record.localMetrics.dependencyActivationIndex / 10
            : null
      })),
    [scoped]
  );

  const stats = useMemo(() => buildStats(scoped), [scoped]);

  if (error) return <AppShell title="趋势"><DatabaseErrorCard message={error} onRetry={retry} /></AppShell>;
  if (!ready || !records) {
    return <AppShell title="趋势"><Card>正在读取趋势...</Card></AppShell>;
  }

  return (
    <AppShell title="趋势与周期复盘">
      <TrainingSubnav />
      <Card>
        <Field label="数据窗口">
          <SelectInput value={windowSize} onChange={(event) => setWindowSize(event.target.value)}>
            <option value="7">最近7条记录</option>
            <option value="14">最近14条记录</option>
            <option value="30">最近30条记录</option>
            <option value="all">全部记录</option>
          </SelectInput>
        </Field>
      </Card>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <MetricCard title="样本量" value={`${scoped.length}条`} />
        <MetricCard title="完成率" value={stats.completionRate === null ? "数据不足" : `${stats.completionRate}%`} />
        <MetricCard title="训练分钟" value={`${stats.totalMinutes}分`} />
        <MetricCard title="依赖激活" value={dependencyActivationLabel(stats.avgDependency)} />
      </div>

      {scoped.length < 3 ? (
        <Card>
          <SectionTitle title="记录不足，暂不判断趋势" desc="至少需要3条正式记录，才会显示趋势解释。应用不会用伪造数据补趋势。" />
        </Card>
      ) : (
        <>
          <ChartCard title="孤独强度前后变化" desc={`样本量 ${scoped.length}。缺失评分不会按0处理。`}>
            <TrendChart data={chartData} lines={[{ key: "before", name: "开始前", color: "#FFB454" }, { key: "after", name: "结束后", color: "#23F0C7" }]} />
          </ChartCard>
          <ChartCard title="稳定评分" desc="情绪、行为、关系稳定评分来自用户自评。">
            <TrendChart data={chartData} lines={[{ key: "emotional", name: "情绪", color: "#23F0C7" }, { key: "behavioral", name: "行为", color: "#36A3FF" }, { key: "relationship", name: "关系", color: "#A66CFF" }]} />
          </ChartCard>
          <ChartCard title="依赖激活指数" desc="图中按0-10缩放显示。该指数只反映当前记录中的行为信号，不代表依恋类型、人格或临床诊断。">
            <TrendChart data={chartData} lines={[{ key: "dependency", name: "依赖激活/10", color: "#FFB454" }]} />
          </ChartCard>
          <Card>
            <SectionTitle title="周期统计" desc={`样本量 ${scoped.length}，统计只基于已有正式记录。`} />
            <div className="grid gap-3 text-sm leading-6 text-slate-300">
              <p>训练完成率：{stats.completionRate ?? "数据不足"}%</p>
              <p>独立行动完成率：{stats.independentRate ?? "数据不足"}%</p>
              <p>联系冲动平均值：{stats.avgUrge ?? "本窗口无触发数据"}</p>
              <p>延迟成功率：{stats.delaySuccessRate ?? "本窗口无触发数据"}%</p>
              <p>最近30天记录覆盖率：{stats.coverage30 ?? "数据不足"}%</p>
              <p>当前训练日：{records.at(-1)?.trainingDay ?? 1}</p>
            </div>
          </Card>
        </>
      )}
    </AppShell>
  );
}

function buildStats(records: DailyRecord[]) {
  const urgeRecords = records.filter((record) => (record.regulation.contactUrgeBefore ?? 0) > 0);
  const first = records[0]?.date;
  const last = records.at(-1)?.date;
  const daySpan = first && last ? Math.max(1, Math.round((Date.parse(last) - Date.parse(first)) / 86_400_000) + 1) : 0;
  return {
    completionRate: rate(records.map((record) => Boolean(record.completedAt))),
    independentRate: rate(records.filter((record) => record.independentAction.done !== null).map((record) => Boolean(record.independentAction.done))),
    avgUrge: avg(urgeRecords.map((record) => record.regulation.contactUrgeBefore)),
    delaySuccessRate: rate(urgeRecords.map((record) => record.regulation.delaySucceeded)),
    totalMinutes: records.reduce((sum, record) => sum + record.exposure.actualMinutes, 0),
    avgDependency: avg(records.map((record) => record.localMetrics?.dependencyActivationIndex ?? null)),
    coverage30: daySpan ? Math.round((records.slice(-30).length / Math.min(30, daySpan)) * 100) : null
  };
}

function MetricCard({ title, value }: { title: string; value: string }) {
  return (
    <Card>
      <p className="text-xs text-slate-400">{title}</p>
      <p className="mt-1 font-mono text-xl text-cyan-100">{value}</p>
    </Card>
  );
}

function ChartCard({ title, desc, children }: { title: string; desc: string; children: React.ReactNode }) {
  return (
    <Card>
      <SectionTitle title={title} desc={desc} />
      {children}
    </Card>
  );
}
