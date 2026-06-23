"use client";

import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Plus, Trash2 } from "lucide-react";
import { db } from "@/db/database";
import { useDatabaseReady } from "@/hooks/useDatabaseReady";
import { AppShell } from "@/components/layout/AppShell";
import { ArchiveSubnav } from "@/components/gamification/ArchiveSubnav";
import { CalibrationPanel } from "@/components/gamification/CalibrationPanel";
import { Button } from "@/components/ui/Button";
import { Card, SectionTitle } from "@/components/ui/Card";
import { DatabaseErrorCard } from "@/components/ui/DatabaseErrorCard";

export function CalibrationClient() {
  const { ready, error, retry } = useDatabaseReady();
  const profile = useLiveQuery(() => db.gameProfile.get("default"), []);
  const items = useLiveQuery(() => db.relationshipCalibrations.orderBy("updatedAt").reverse().toArray(), [], []);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  if (error) return <AppShell title="现实校准舱"><DatabaseErrorCard message={error} onRetry={retry} /></AppShell>;
  if (!ready || !profile) return <AppShell title="现实校准舱"><Card>正在读取本地观察档案...</Card></AppShell>;
  if (!profile.calibrationEnabled) return <AppShell title="现实校准舱"><ArchiveSubnav /><Card><SectionTitle title="校准舱默认关闭" desc="此模块可能包含敏感关系信息。请在设置中主动开启；数据只保存在本机，不会默认进入AI负载。" /></Card></AppShell>;
  const selected = items.find((item) => item.id === selectedId);
  return <AppShell title="心动对象现实校准舱"><ArchiveSubnav calibrationEnabled /><Card><SectionTitle title="关系观察档案" desc="记录事实、投射与互惠，不给真实人物评分、排名或诊断。" /><div className="flex gap-2 overflow-x-auto">{items.map((item) => <Button key={item.id} variant={selectedId === item.id ? "secondary" : "ghost"} onClick={() => { setSelectedId(item.id); setCreating(false); }}>{item.alias}</Button>)}<Button variant="ghost" onClick={() => { setSelectedId(null); setCreating(true); }}><Plus className="h-4 w-4" />新建</Button></div>{selected ? <Button className="mt-3" variant="danger" onClick={async () => { await db.relationshipCalibrations.delete(selected.id); setSelectedId(null); }}><Trash2 className="h-4 w-4" />删除当前档案</Button> : null}</Card>{selected || creating || !items.length ? <CalibrationPanel key={selected?.id ?? "new"} initial={selected} onSaved={(id) => { setSelectedId(id); setCreating(false); }} /> : <Card>选择一个档案继续复盘，或新建观察档案。</Card>}</AppShell>;
}
