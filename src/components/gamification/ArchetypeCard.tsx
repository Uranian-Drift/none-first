"use client";

import Image from "next/image";
import { useState } from "react";
import { Check, LockKeyhole } from "lucide-react";
import type { RelationshipArchetype } from "@/data/archetypes";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

export function ArchetypeCard({ archetype, unlockLevel, selected, onSelect }: { archetype: RelationshipArchetype; unlockLevel: number; selected: boolean; onSelect: () => void }) {
  const [src, setSrc] = useState(archetype.illustration);
  const sections = [
    [1, "相处需要", archetype.relationshipNeeds],
    [2, "潜在限制", archetype.limitations],
    [3, "适配观察问题", archetype.compatibilityQuestions],
    [4, "需要留意的风险信号", archetype.warningSigns]
  ] as const;
  return (
    <Card>
      <div className="grid grid-cols-[88px_1fr] gap-4">
        <div className="relative aspect-[3/4] overflow-hidden rounded-lg border border-white/10 bg-black/30"><Image src={src} alt={`${archetype.name}虚构成年${archetype.genderPresentation === "female" ? "女性" : "男性"}角色占位立绘`} fill sizes="88px" className="object-cover" onError={() => setSrc("/characters/placeholder.svg")} /></div>
        <div className="min-w-0"><p className="text-xs text-slate-500">虚构成年人 · {archetype.ageRange}岁 · {archetype.genderPresentation === "female" ? "女性呈现" : "男性呈现"}</p><h2 className="mt-1 text-lg font-semibold text-white">{archetype.name}</h2><p className="mt-2 text-sm leading-6 text-slate-300">{archetype.summary}</p></div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">{archetype.traits.slice(0, 3).map((trait) => <span key={trait} className="rounded-md border border-cyan-300/15 bg-cyan-300/[0.06] px-2 py-1 text-xs text-cyan-100">{trait}</span>)}</div>
      <div className="mt-4 space-y-3">{sections.map(([required, title, items]) => unlockLevel >= required ? <div key={title}><h3 className="text-sm font-medium text-white">{title}</h3><ul className="mt-1 space-y-1 text-sm leading-6 text-slate-400">{items.map((item) => <li key={item}>· {item}</li>)}</ul></div> : <div key={title} className="flex items-center gap-2 border-t border-white/[0.06] pt-3 text-xs text-slate-600"><LockKeyhole className="h-3.5 w-3.5" />继续真实训练后解锁“{title}”</div>)}</div>
      <Button className="mt-4 w-full" variant={selected ? "secondary" : "ghost"} onClick={onSelect}>{selected ? <><Check className="h-4 w-4" />已加入适配探索</> : "加入适配探索"}</Button>
    </Card>
  );
}
