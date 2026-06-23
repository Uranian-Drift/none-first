"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { storyChapters } from "@/data/storyChapters";
import { db } from "@/db/database";
import { useDatabaseReady } from "@/hooks/useDatabaseReady";
import { AppShell } from "@/components/layout/AppShell";
import { ArchiveSubnav } from "@/components/gamification/ArchiveSubnav";
import { ChapterMap } from "@/components/gamification/ChapterMap";
import { Card } from "@/components/ui/Card";
import { DatabaseErrorCard } from "@/components/ui/DatabaseErrorCard";

export function StoryClient() {
  const { ready, error, retry } = useDatabaseReady();
  const profile = useLiveQuery(() => db.gameProfile.get("default"), []);
  const progress = useLiveQuery(() => db.storyProgress.toArray(), [], []);
  if (error) return <AppShell title="剧情档案"><DatabaseErrorCard message={error} onRetry={retry} /></AppShell>;
  if (!ready || !profile) return <AppShell title="剧情档案"><Card>正在读取剧情...</Card></AppShell>;
  return <AppShell title="八章主线"><ArchiveSubnav calibrationEnabled={profile.calibrationEnabled} />{profile.storyEnabled ? <ChapterMap chapters={storyChapters} progress={progress} /> : <Card>剧情文本已在设置中关闭，训练课程与历史记录仍可正常使用。</Card>}</AppShell>;
}
