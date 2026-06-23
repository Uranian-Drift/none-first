"use client";

import { useState } from "react";
import { db } from "@/db/database";
import { createDefaultSettings } from "@/db/repositories";
import { todayISO } from "@/lib/date/today";
import type { AIWindow, ProgressionMode } from "@/types/domain";
import { Button } from "@/components/ui/Button";
import { Card, SectionTitle } from "@/components/ui/Card";
import { Field, SelectInput, TextInput, Toggle } from "@/components/ui/Fields";

export function Onboarding() {
  const [step, setStep] = useState(1);
  const [startDate, setStartDate] = useState(todayISO());
  const [mode, setMode] = useState<ProgressionMode>("completion");
  const [dailyTargetTime, setDailyTargetTime] = useState("");
  const [aiEnabled, setAiEnabled] = useState(false);
  const [aiWindow, setAIWindow] = useState<AIWindow>(7);
  const [allowText, setAllowText] = useState(false);
  const [includeAI, setIncludeAI] = useState(true);

  async function finish() {
    const settings = createDefaultSettings(startDate);
    await db.settings.put({
      ...settings,
      progressionMode: mode,
      dailyTargetTime,
      aiEnabled,
      aiDataWindow: aiWindow,
      allowTodayFreeText: allowText,
      allowRecentFreeText: false,
      exportIncludeAI: includeAI
    });
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md items-center px-4 py-8">
      <Card className="w-full">
        <p className="font-mono text-xs uppercase tracking-[0.22em] text-cyan-200">NEON ANCHOR</p>
        <h1 className="mt-2 text-3xl font-semibold text-white">情绪自主与关系训练系统</h1>
        <p className="mt-2 text-sm leading-6 text-slate-400">Emotional Autonomy Training System</p>

        {step === 1 ? (
          <div className="mt-6 space-y-4">
            <SectionTitle title="开始前确认" />
            {["数据默认保存在当前设备。", "AI分析只会发送你允许的数据。", "AI不是心理咨询或医疗诊断。", "记录中断不会清零。"].map((text) => (
              <div key={text} className="rounded-lg border border-cyan-300/10 bg-white/[0.03] px-3 py-3 text-sm text-slate-200">
                {text}
              </div>
            ))}
            <Button className="w-full" onClick={() => setStep(2)}>
              继续设置
            </Button>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="mt-6 space-y-4">
            <SectionTitle title="训练设置" />
            <Field label="训练开始日期">
              <TextInput type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} />
            </Field>
            <Field label="训练推进方式">
              <SelectInput value={mode} onChange={(event) => setMode(event.target.value as ProgressionMode)}>
                <option value="completion">按完成次数推进</option>
                <option value="calendar">按自然日期推进</option>
              </SelectInput>
            </Field>
            <Field label="每日目标时间">
              <TextInput type="time" value={dailyTargetTime} onChange={(event) => setDailyTargetTime(event.target.value)} />
            </Field>
            <Toggle checked={aiEnabled} onChange={setAiEnabled} label="启用AI分析" />
            <Field label="AI数据窗口">
              <SelectInput value={aiWindow} onChange={(event) => setAIWindow(Number(event.target.value) as AIWindow)}>
                <option value={1}>今日</option>
                <option value={7}>最近7条记录</option>
                <option value={14}>最近14条记录</option>
              </SelectInput>
            </Field>
            <Toggle checked={allowText} onChange={setAllowText} label="允许发送自由文本给AI" />
            <Toggle checked={includeAI} onChange={setIncludeAI} label="导出Markdown包含AI分析" />
            <div className="grid grid-cols-2 gap-2">
              <Button variant="ghost" onClick={() => setStep(1)}>
                返回
              </Button>
              <Button onClick={() => setStep(3)}>继续</Button>
            </div>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="mt-6 space-y-4">
            <SectionTitle title="开始训练" desc="训练日默认按已完成记录推进，休息回来会接着下一天。" />
            <Button className="w-full" onClick={finish}>
              进入今日
            </Button>
          </div>
        ) : null}
      </Card>
    </div>
  );
}
