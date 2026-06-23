"use client";

import { useState } from "react";
import { Flag, ShieldAlert } from "lucide-react";
import type { BossChallenge } from "@/data/bossChallenges";
import { saveBossAttempt } from "@/lib/gamification/engine";
import { Button } from "@/components/ui/Button";
import { Card, SectionTitle } from "@/components/ui/Card";
import { Field, TextArea } from "@/components/ui/Fields";

export function BossCard({ boss, completed }: { boss: BossChallenge; completed: boolean }) {
  const [open, setOpen] = useState(false);
  const [reflection, setReflection] = useState("");
  const [status, setStatus] = useState(completed ? "已完成，可再次练习" : "尚未完成");
  async function save(done: boolean) {
    await saveBossAttempt({ bossId: boss.id, chapterNumber: boss.chapterNumber, reflection, completed: done });
    setStatus(done ? "挑战记录已完成" : "已保存，稍后继续");
    setOpen(false);
  }
  return (
    <Card className="border-orange-300/25">
      <SectionTitle title={`阶段挑战 · ${boss.title}`} desc={status} />
      <div className="flex gap-3"><ShieldAlert className="mt-1 h-5 w-5 shrink-0 text-orange-200" /><div className="text-sm leading-6 text-slate-300"><p>{boss.condition}</p><p className="mt-1 text-slate-400">完成标准：{boss.successCriterion}</p></div></div>
      {!open ? <div className="mt-4 grid grid-cols-2 gap-2"><Button variant="ghost" onClick={() => save(false)}>稍后处理</Button><Button variant="secondary" onClick={() => setOpen(true)}><Flag className="h-4 w-4" />开始挑战</Button></div> : <div className="mt-4 space-y-3"><p className="rounded-lg border border-orange-300/15 bg-orange-300/[0.06] p-3 text-sm text-orange-100">准备提示：{boss.preparation}</p><Field label="挑战记录"><TextArea value={reflection} onChange={(event) => setReflection(event.target.value)} placeholder="记录过程、冲动和最终结果" /></Field><div className="grid grid-cols-2 gap-2"><Button variant="ghost" onClick={() => save(false)}>保存进度</Button><Button variant="secondary" onClick={() => save(true)}>完成记录</Button></div></div>}
    </Card>
  );
}
