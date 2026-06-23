import { MapPinned } from "lucide-react";
import type { StoryChapter } from "@/data/storyChapters";

export function StoryCard({ chapter, compact = false }: { chapter: StoryChapter; compact?: boolean }) {
  return (
    <div className="rounded-lg border border-white/10 bg-black/20 p-4" style={{ borderLeftColor: chapter.themeColor, borderLeftWidth: 3 }}>
      <div className="flex items-start gap-3">
        <MapPinned className="mt-0.5 h-5 w-5 shrink-0" style={{ color: chapter.themeColor }} />
        <div className="min-w-0">
          <p className="font-mono text-xs text-slate-500">CHAPTER {chapter.chapterNumber} · DAY {chapter.dayRange[0]}-{chapter.dayRange[1]}</p>
          <h3 className="mt-1 font-semibold text-white">{chapter.title}</h3>
          <p className="mt-1 text-sm text-slate-400">{chapter.subtitle} · {chapter.academy.join(" / ")}</p>
          {!compact ? <p className="mt-3 text-sm leading-6 text-slate-300">{chapter.intro}</p> : null}
        </div>
      </div>
    </div>
  );
}
