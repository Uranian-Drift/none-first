"use client";

import { useState } from "react";
import { Plus, Save } from "lucide-react";
import { db } from "@/db/database";
import { nowISO } from "@/lib/date/today";
import { getCalibrationGuidance } from "@/lib/gamification/calibration";
import type { MismatchSignal, ReciprocitySignal, RelationshipCalibration } from "@/types/gamification";
import { Button } from "@/components/ui/Button";
import { Card, SectionTitle } from "@/components/ui/Card";
import { Field, SelectInput, TextArea, TextInput } from "@/components/ui/Fields";

const lines = (value: string) => value.split(/\r?\n/).map((item) => item.trim()).filter(Boolean);
const join = (value: string[]) => value.join("\n");

function emptyCalibration(): RelationshipCalibration {
  const now = nowISO();
  return { id: crypto.randomUUID(), alias: "", relationshipStage: "unknown", createdAt: now, updatedAt: now, confirmedFacts: [], projections: [], admiredTraits: [], concerns: [], reciprocitySignals: [], mismatchSignals: [], controllableActions: [], uncontrollableOutcomes: [], nextAction: "", stopConditions: [] };
}

export function CalibrationPanel({ initial, onSaved }: { initial?: RelationshipCalibration; onSaved: (id: string) => void }) {
  const [value, setValue] = useState<RelationshipCalibration>(() => initial ?? emptyCalibration());
  const [reciprocityText, setReciprocityText] = useState("");
  const [reciprocityType, setReciprocityType] = useState<ReciprocitySignal["evidenceType"]>("initiative");
  const [mismatchText, setMismatchText] = useState("");
  const [mismatchType, setMismatchType] = useState<MismatchSignal["signalType"]>("unclear_intent");
  const guidance = getCalibrationGuidance(value);
  async function save() {
    const updated = { ...value, alias: value.alias.trim() || "未命名观察档案", updatedAt: nowISO() };
    await db.relationshipCalibrations.put(updated);
    setValue(updated);
    onSaved(updated.id);
  }
  function addReciprocity() { if (!reciprocityText.trim()) return; setValue((current) => ({ ...current, reciprocitySignals: [...current.reciprocitySignals, { description: reciprocityText.trim(), evidenceType: reciprocityType }] })); setReciprocityText(""); }
  function addMismatch() { if (!mismatchText.trim()) return; setValue((current) => ({ ...current, mismatchSignals: [...current.mismatchSignals, { description: mismatchText.trim(), signalType: mismatchType }] })); setMismatchText(""); }
  return (
    <div className="space-y-4">
      <Card><SectionTitle title="档案信息" desc="使用代号即可，不要填写可识别对方身份的信息。" /><div className="grid gap-4"><Field label="对象代号"><TextInput value={value.alias} onChange={(event) => setValue({ ...value, alias: event.target.value })} placeholder="例如：A" /></Field><Field label="当前关系阶段"><SelectInput value={value.relationshipStage} onChange={(event) => setValue({ ...value, relationshipStage: event.target.value as RelationshipCalibration["relationshipStage"] })}>{Object.entries(stageLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</SelectInput></Field></div></Card>
      <CalibrationTextCard title="已确认事实" desc="只写你实际知道、可以验证的内容。" value={join(value.confirmedFacts)} onChange={(text) => setValue({ ...value, confirmedFacts: lines(text) })} placeholder="对方主动约过我一次\n对方明确说目前不想恋爱" />
      <CalibrationTextCard title="我的投射与期待" desc="写下大脑补完的解释，不把它们当作事实。" value={join(value.projections)} onChange={(text) => setValue({ ...value, projections: lines(text) })} placeholder="对方不回复可能是在测试我" />
      <CalibrationTextCard title="欣赏与担忧" desc="欣赏不等于适配，担忧也不等于诊断。" value={join(value.admiredTraits)} onChange={(text) => setValue({ ...value, admiredTraits: lines(text) })} placeholder="每行一项欣赏的特质" second={{ label: "担忧", value: join(value.concerns), onChange: (text) => setValue({ ...value, concerns: lines(text) }), placeholder: "每行一项现实担忧" }} />
      <Card><SectionTitle title="互惠信号" desc="记录主动、投入、关心、一致性、尊重边界或表达清楚。" /><SignalRows items={value.reciprocitySignals.map((item) => `${reciprocityLabels[item.evidenceType]}：${item.description}`)} /><div className="mt-3 grid gap-2"><SelectInput value={reciprocityType} onChange={(event) => setReciprocityType(event.target.value as ReciprocitySignal["evidenceType"])}>{Object.entries(reciprocityLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</SelectInput><TextInput value={reciprocityText} onChange={(event) => setReciprocityText(event.target.value)} placeholder="描述一个可观察信号" /><Button variant="ghost" onClick={addReciprocity}><Plus className="h-4 w-4" />添加互惠信号</Button></div></Card>
      <Card><SectionTitle title="不匹配信号" desc="记录行为与事实，不给对方贴人格或疾病标签。" /><SignalRows items={value.mismatchSignals.map((item) => `${mismatchLabels[item.signalType]}：${item.description}`)} /><div className="mt-3 grid gap-2"><SelectInput value={mismatchType} onChange={(event) => setMismatchType(event.target.value as MismatchSignal["signalType"])}>{Object.entries(mismatchLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</SelectInput><TextInput value={mismatchText} onChange={(event) => setMismatchText(event.target.value)} placeholder="描述一个可观察信号" /><Button variant="ghost" onClick={addMismatch}><Plus className="h-4 w-4" />添加不匹配信号</Button></div></Card>
      <CalibrationTextCard title="可控制与不可控制" desc="把你的行动与对方的选择分开。" value={join(value.controllableActions)} onChange={(text) => setValue({ ...value, controllableActions: lines(text) })} placeholder="我如何表达\n我是否继续投入" second={{ label: "不可控制", value: join(value.uncontrollableOutcomes), onChange: (text) => setValue({ ...value, uncontrollableOutcomes: lines(text) }), placeholder: "对方是否喜欢我\n对方的回复速度" }} />
      <Card><SectionTitle title="下一步与停止条件" /><div className="grid gap-4"><Field label="下一步行动"><TextArea value={value.nextAction} onChange={(event) => setValue({ ...value, nextAction: event.target.value })} /></Field><Field label="停止继续投入的条件"><TextArea value={join(value.stopConditions)} onChange={(event) => setValue({ ...value, stopConditions: lines(event.target.value) })} placeholder="每行一个明确条件" /></Field><Field label="复盘日期"><TextInput type="date" value={value.reviewDate ?? ""} onChange={(event) => setValue({ ...value, reviewDate: event.target.value || undefined })} /></Field></div></Card>
      <Card className="border-cyan-300/30"><SectionTitle title="当前校准提示" desc="这是基于你输入规则整理的观察方向，不是对方诊断。" /><p className="text-lg font-semibold text-cyan-50">{guidance}</p></Card>
      <Button className="w-full" onClick={save}><Save className="h-4 w-4" />保存观察档案</Button>
    </div>
  );
}

function CalibrationTextCard({ title, desc, value, onChange, placeholder, second }: { title: string; desc: string; value: string; onChange: (value: string) => void; placeholder: string; second?: { label: string; value: string; onChange: (value: string) => void; placeholder: string } }) {
  return <Card><SectionTitle title={title} desc={desc} /><div className="grid gap-4"><Field label={second ? "欣赏" : title}><TextArea value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} /></Field>{second ? <Field label={second.label}><TextArea value={second.value} onChange={(event) => second.onChange(event.target.value)} placeholder={second.placeholder} /></Field> : null}</div></Card>;
}
function SignalRows({ items }: { items: string[] }) { return items.length ? <div className="space-y-2">{items.map((item, index) => <p key={`${item}-${index}`} className="rounded-lg border border-white/10 bg-white/[0.03] p-2 text-sm text-slate-300">{item}</p>)}</div> : <p className="text-sm text-slate-500">尚未记录</p>; }
const stageLabels = { unknown: "尚不明确", acquaintance: "认识", friend: "朋友", dating: "约会中", ambiguous: "关系模糊", partner: "伴侣", separated: "已分开" };
const reciprocityLabels = { initiative: "主动", time_investment: "时间投入", care: "关心", consistency: "一致性", boundary_respect: "尊重边界", clarity: "表达清楚" };
const mismatchLabels = { avoidance: "回避", inconsistency: "言行不一致", boundary_violation: "边界被忽视", one_sided: "长期单向", unclear_intent: "意图不清", value_conflict: "价值冲突" };
