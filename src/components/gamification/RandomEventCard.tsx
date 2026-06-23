"use client";

import { useState } from "react";
import { Radio } from "lucide-react";
import { completeRandomEvent } from "@/lib/gamification/engine";
import type { RandomEventHistory, RandomTrainingEvent } from "@/types/gamification";
import { Button } from "@/components/ui/Button";
import { Card, SectionTitle } from "@/components/ui/Card";

export function RandomEventCard({ event, date, trainingDay, history }: { event: RandomTrainingEvent; date: string; trainingDay: number; history?: RandomEventHistory }) {
  const [selected, setSelected] = useState(history?.choiceId ?? "");
  const [saving, setSaving] = useState(false);
  const choice = event.choices.find((item) => item.id === selected);
  async function choose(id: string) {
    if (history) return;
    setSelected(id);
    setSaving(true);
    await completeRandomEvent(event, date, trainingDay, id);
    setSaving(false);
  }
  return (
    <Card>
      <SectionTitle title="今日随机事件" desc={`${event.title} · 关联${coreLabel[event.linkedCore]}核心`} />
      <div className="flex gap-3"><Radio className="mt-1 h-5 w-5 shrink-0 text-purple-200" /><p className="text-sm leading-6 text-slate-200">{event.scenario}</p></div>
      <div className="mt-4 grid gap-2">
        {event.choices.map((item) => <Button key={item.id} variant={selected === item.id ? "secondary" : "ghost"} className="h-auto min-h-11 justify-start py-3 text-left" disabled={saving || Boolean(history)} onClick={() => choose(item.id)}>{item.label}</Button>)}
      </div>
      {choice ? <div className="mt-4 space-y-2 rounded-lg border border-purple-300/20 bg-purple-300/[0.06] p-3 text-sm leading-6 text-slate-300"><p><span className="text-purple-200">短期效果：</span>{choice.shortTermEffect}</p><p><span className="text-purple-200">可能强化：</span>{choice.reinforcedPattern}</p><p><span className="text-cyan-200">稳健替代：</span>{choice.steadierAlternative}</p></div> : null}
    </Card>
  );
}

const coreLabel = { solitude: "独处", action: "行动", emotion: "情绪", expression: "表达", relationship: "关系" };
