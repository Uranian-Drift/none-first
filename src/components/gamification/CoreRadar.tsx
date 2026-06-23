"use client";

import { PolarAngleAxis, PolarGrid, Radar, RadarChart, ResponsiveContainer } from "recharts";
import type { GameProgress } from "@/types/gamification";

export function CoreRadar({ progress }: { progress: GameProgress }) {
  const data = [
    { name: "独处", value: progress.solitudeCore ?? 0 },
    { name: "行动", value: progress.actionCore ?? 0 },
    { name: "情绪", value: progress.emotionCore ?? 0 },
    { name: "表达", value: progress.expressionCore ?? 0 },
    { name: "关系", value: progress.relationshipCore ?? 0 }
  ];
  return (
    <div className="h-56 w-full" aria-label="五大核心雷达图">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={data} outerRadius="70%">
          <PolarGrid stroke="rgba(148,163,184,.22)" />
          <PolarAngleAxis dataKey="name" tick={{ fill: "#a8bdcc", fontSize: 12 }} />
          <Radar dataKey="value" stroke="#23f0c7" fill="#23f0c7" fillOpacity={0.18} isAnimationActive={false} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
