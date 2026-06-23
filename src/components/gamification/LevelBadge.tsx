import { ShieldCheck } from "lucide-react";

export function LevelBadge({ level, title }: { level: number; title: string }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-lg border border-cyan-300/25 bg-cyan-300/10 px-3 py-2 text-sm text-cyan-50">
      <ShieldCheck className="h-4 w-4" /> Lv.{level} {title}
    </span>
  );
}
