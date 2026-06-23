"use client";

import { useState } from "react";
import { Check, Wrench } from "lucide-react";
import { trainingTools } from "@/data/trainingTools";
import { todayISO } from "@/lib/date/today";
import { logToolUsage } from "@/lib/gamification/engine";
import { AppShell } from "@/components/layout/AppShell";
import { TrainingSubnav } from "@/components/gamification/TrainingSubnav";
import { Button } from "@/components/ui/Button";
import { Card, SectionTitle } from "@/components/ui/Card";

export function ToolsClient() {
  const [used, setUsed] = useState<string[]>([]);
  async function recordToolUse(id: string) { await logToolUsage(id, todayISO()); setUsed((current) => [...new Set([...current, id])]); }
  return <AppShell title="训练工具"><TrainingSubnav /><Card><SectionTitle title="8件行为工具" desc="工具帮助你暂停、识别和表达，不保证任何关系结果。单日重复使用不会重复结算。" /></Card><div className="grid gap-3 md:grid-cols-2">{trainingTools.map((tool) => <Card key={tool.id}><div className="flex items-start gap-3"><Wrench className="h-5 w-5 shrink-0 text-cyan-200" /><div><h2 className="font-semibold text-white">{tool.name}</h2><p className="mt-1 text-xs text-slate-500">{tool.duration} · {coreLabels[tool.core]}核心</p></div></div><p className="mt-3 text-sm leading-6 text-slate-300">{tool.description}</p><ol className="mt-3 space-y-2 text-sm text-slate-400">{tool.steps.map((step, index) => <li key={step}>{index + 1}. {step}</li>)}</ol><Button className="mt-4 w-full" variant={used.includes(tool.id) ? "ghost" : "secondary"} onClick={() => recordToolUse(tool.id)}>{used.includes(tool.id) ? <><Check className="h-4 w-4" />今日已使用</> : "记录一次使用"}</Button></Card>)}</div></AppShell>;
}
const coreLabels = { solitude: "独处", action: "行动", emotion: "情绪", expression: "表达", relationship: "关系" };
