import type { GameProgress } from "@/types/gamification";

const cores = [
  ["solitudeCore", "独处核心", "#315CFF"],
  ["actionCore", "行动核心", "#00A7FF"],
  ["emotionCore", "情绪核心", "#9A5CFF"],
  ["expressionCore", "表达核心", "#20D7A7"],
  ["relationshipCore", "关系核心", "#23F0C7"]
] as const;

export function CoreProgressBars({ progress }: { progress: GameProgress }) {
  return (
    <div className="space-y-3">
      {cores.map(([key, label, color]) => {
        const value = progress[key];
        return (
          <div key={key}>
            <div className="mb-1 flex items-center justify-between gap-3 text-xs">
              <span className="text-slate-300">{label}</span>
              <span className="font-mono text-slate-400">{value ?? "记录不足"}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-white/[0.06]" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value ?? undefined}>
              <div className="h-full rounded-full transition-[width]" style={{ width: `${value ?? 0}%`, backgroundColor: color }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
