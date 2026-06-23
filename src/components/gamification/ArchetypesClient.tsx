"use client";

import { useEffect, useMemo } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { relationshipArchetypes } from "@/data/archetypes";
import { db } from "@/db/database";
import { nowISO } from "@/lib/date/today";
import { useDatabaseReady } from "@/hooks/useDatabaseReady";
import { AppShell } from "@/components/layout/AppShell";
import { ArchiveSubnav } from "@/components/gamification/ArchiveSubnav";
import { ArchetypeCard } from "@/components/gamification/ArchetypeCard";
import { Card, SectionTitle } from "@/components/ui/Card";
import { DatabaseErrorCard } from "@/components/ui/DatabaseErrorCard";

export function ArchetypesClient() {
  const { ready, error, retry } = useDatabaseReady();
  const profile = useLiveQuery(() => db.gameProfile.get("default"), []);
  const progress = useLiveQuery(() => db.gameProgress.get("default"), []);
  const count = useLiveQuery(() => db.dailyRecords.filter((record) => Boolean(record.completedAt)).count(), [], 0);
  const saved = useLiveQuery(() => db.archetypeProgress.toArray(), [], []);
  const unlockLevel = count >= 45 ? 4 : count >= 30 ? 3 : count >= 15 ? 2 : count >= 5 ? 1 : 0;

  useEffect(() => {
    if (!ready) return;
    db.archetypeProgress.toArray().then((currentRows) => {
      const now = nowISO();
      return db.archetypeProgress.bulkPut(relationshipArchetypes.map((item) => {
        const current = currentRows.find((row) => row.archetypeId === item.id);
        return { id: current?.id ?? item.id, archetypeId: item.id, unlockLevel: Math.max(current?.unlockLevel ?? 0, unlockLevel), selected: current?.selected ?? false, updatedAt: now };
      }));
    });
  }, [ready, unlockLevel]);

  const filtered = useMemo(() => relationshipArchetypes.filter((item) => profile?.characterPreference === "mixed" || item.genderPresentation === profile?.characterPreference), [profile?.characterPreference]);
  const selected = saved.filter((item) => item.selected);
  async function toggle(id: string) {
    const row = saved.find((item) => item.archetypeId === id);
    if (!row) return;
    if (!row.selected && selected.length >= 3) return;
    await db.archetypeProgress.update(row.id, { selected: !row.selected, updatedAt: nowISO() });
  }
  if (error) return <AppShell title="关系原型"><DatabaseErrorCard message={error} onRetry={retry} /></AppShell>;
  if (!ready || !profile || !progress) return <AppShell title="关系原型"><Card>正在读取原型档案...</Card></AppShell>;
  return (
    <AppShell title="关系原型档案">
      <ArchiveSubnav calibrationEnabled={profile.calibrationEnabled} />
      {!profile.archetypesEnabled ? <Card>角色原型已在设置中关闭。训练记录、等级与核心指标不受影响。</Card> : <><Card><SectionTitle title="适配探索" desc={`可选最多3个，目前已选${selected.length}个。原型用于观察相处结构，不代表真实人物类型，也不生成匹配百分比。`} />{selected.length ? <div className="space-y-2 text-sm leading-6 text-slate-300"><p>当前观察：{progress.relationshipCore === null ? "数据不足" : progress.relationshipCore >= 65 ? "当前较适配" : progress.relationshipCore >= 45 ? "需要进一步观察" : "可能存在明显挑战"}</p><p>继续训练：{progress.expressionCore === null || progress.expressionCore < 60 ? "直接表达需要与边界" : "保持清楚表达，同时观察长期互惠"}</p></div> : <p className="text-sm text-slate-400">从下方选择你想理解的相处原型。</p>}</Card><div className="grid gap-3 md:grid-cols-2">{filtered.map((archetype) => { const row = saved.find((item) => item.archetypeId === archetype.id); return <ArchetypeCard key={archetype.id} archetype={archetype} unlockLevel={row?.unlockLevel ?? unlockLevel} selected={Boolean(row?.selected)} onSelect={() => toggle(archetype.id)} />; })}</div></>}
    </AppShell>
  );
}
