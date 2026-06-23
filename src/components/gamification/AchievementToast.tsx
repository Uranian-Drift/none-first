"use client";

import { Award, X } from "lucide-react";
import { db } from "@/db/database";
import { nowISO } from "@/lib/date/today";
import type { AchievementDefinition, UserAchievement } from "@/types/gamification";

export function AchievementToast({ unlock, achievement }: { unlock: UserAchievement; achievement: AchievementDefinition }) {
  return (
    <div className="fixed inset-x-4 top-[calc(82px+env(safe-area-inset-top))] z-40 mx-auto max-w-md rounded-lg border border-purple-300/35 bg-[#141022]/95 p-4 shadow-2xl backdrop-blur md:top-6 md:right-6 md:left-auto md:w-96" role="status">
      <div className="flex items-start gap-3"><Award className="h-6 w-6 shrink-0 text-purple-200" /><div className="min-w-0 flex-1"><p className="text-xs text-purple-200">新成就</p><h3 className="mt-1 font-semibold text-white">{achievement.title}</h3><p className="mt-1 text-sm text-slate-300">{achievement.description}</p></div><button type="button" className="min-h-8 p-1 text-slate-400" aria-label="关闭成就提示" onClick={() => db.userAchievements.update(unlock.id, { popupSeenAt: nowISO() })}><X className="h-4 w-4" /></button></div>
    </div>
  );
}
