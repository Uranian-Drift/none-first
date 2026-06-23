import { BadgeCheck, KeyRound, MemoryStick, Zap } from "lucide-react";
import type { GameProgress } from "@/types/gamification";

export function RewardSummary({ progress }: { progress: GameProgress }) {
  const items = [
    [Zap, "核心能量", progress.totalCoreEnergy, "text-cyan-200"],
    [MemoryStick, "记忆碎片", progress.memoryFragments, "text-purple-200"],
    [BadgeCheck, "边界徽章", progress.boundaryBadges, "text-emerald-200"],
    [KeyRound, "航行权限", progress.navigationPermissions, "text-orange-200"]
  ] as const;
  return (
    <div className="grid grid-cols-2 gap-2">
      {items.map(([Icon, label, value, color]) => (
        <div key={label} className="rounded-lg border border-white/10 bg-white/[0.03] p-3">
          <div className="flex items-center gap-2 text-xs text-slate-400"><Icon className={`h-4 w-4 ${color}`} />{label}</div>
          <p className="mt-2 font-mono text-xl text-white">{value}</p>
        </div>
      ))}
    </div>
  );
}
