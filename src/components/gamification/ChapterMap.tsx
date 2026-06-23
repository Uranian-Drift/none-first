import { LockKeyhole } from "lucide-react";
import { StoryCard } from "@/components/gamification/StoryCard";
import type { StoryChapter } from "@/data/storyChapters";
import type { StoryProgress } from "@/types/gamification";

export function ChapterMap({ chapters, progress }: { chapters: StoryChapter[]; progress: StoryProgress[] }) {
  return <div className="space-y-3">{chapters.map((chapter) => {
    const state = progress.find((item) => item.chapterNumber === chapter.chapterNumber)?.status ?? (chapter.chapterNumber === 1 ? "unlocked" : "locked");
    return <div key={chapter.id} className={state === "locked" ? "opacity-55" : ""}><StoryCard chapter={chapter} compact={state === "locked"} />{state === "locked" ? <p className="-mt-3 ml-4 inline-flex items-center gap-1 rounded-md bg-[#0b111a] px-2 py-1 text-xs text-slate-500"><LockKeyhole className="h-3 w-3" />{chapter.unlockCondition}</p> : null}</div>;
  })}</div>;
}
