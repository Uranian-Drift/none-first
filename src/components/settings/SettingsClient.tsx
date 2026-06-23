"use client";

import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Download, KeyRound, Unplug, Upload, WifiOff } from "lucide-react";
import { db } from "@/db/database";
import { createDefaultSettings, importBackup, saveSettings } from "@/db/repositories";
import { buildJSONBackup, parseJSONBackup, type BackupEnvelope } from "@/lib/export/jsonBackup";
import { buildMarkdownExport } from "@/lib/export/markdown";
import { nowISO, todayISO } from "@/lib/date/today";
import type { AIWindow, AppSettings, ImportConflictMode } from "@/types/domain";
import type { GameProfile } from "@/types/gamification";
import { useDatabaseReady } from "@/hooks/useDatabaseReady";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { Card, SectionTitle } from "@/components/ui/Card";
import { Field, SelectInput, TextInput, Toggle } from "@/components/ui/Fields";
import { useToast } from "@/components/ui/Toast";
import { syncGameProgress } from "@/lib/gamification/engine";
import { DatabaseErrorCard } from "@/components/ui/DatabaseErrorCard";

type AIStatus = {
  configured: boolean;
  defaultModel: string;
  proModelAvailable: boolean;
  keySource: "environment" | "browser" | "none";
  canSaveBrowserKey: boolean;
};

function downloadFile(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function SettingsClient() {
  const { ready, error, retry } = useDatabaseReady();
  const { showToast } = useToast();
  const settings = useLiveQuery(async () => (await db.settings.get("default")) ?? null, []);
  const records = useLiveQuery(() => db.dailyRecords.toArray(), [], []);
  const reports = useLiveQuery(() => db.aiReports.toArray(), [], []);
  const drafts = useLiveQuery(() => db.drafts.toArray(), [], []);
  const gameProfile = useLiveQuery(() => db.gameProfile.get("default"), []);
  const gameProgress = useLiveQuery(() => db.gameProgress.toArray(), [], []);
  const rewardEvents = useLiveQuery(() => db.rewardEvents.toArray(), [], []);
  const userAchievements = useLiveQuery(() => db.userAchievements.toArray(), [], []);
  const randomEventHistory = useLiveQuery(() => db.randomEventHistory.toArray(), [], []);
  const bossAttempts = useLiveQuery(() => db.bossAttempts.toArray(), [], []);
  const toolsUsage = useLiveQuery(() => db.toolsUsage.toArray(), [], []);
  const storyProgress = useLiveQuery(() => db.storyProgress.toArray(), [], []);
  const archetypeProgress = useLiveQuery(() => db.archetypeProgress.toArray(), [], []);
  const relationshipCalibrations = useLiveQuery(() => db.relationshipCalibrations.toArray(), [], []);
  const [aiStatus, setAIStatus] = useState<AIStatus | null>(null);
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [apiKeySaving, setApiKeySaving] = useState(false);
  const [storage, setStorage] = useState("未知");
  const [backupPreview, setBackupPreview] = useState<BackupEnvelope | null>(null);
  const [backupText, setBackupText] = useState("");
  const [conflictMode, setConflictMode] = useState<ImportConflictMode>("skip");
  const [confirmText, setConfirmText] = useState("");
  const [online, setOnline] = useState(() => (typeof navigator === "undefined" ? true : navigator.onLine));

  useEffect(() => {
    fetch("/api/ai/status", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("AI_STATUS_UNAVAILABLE");
        return response.json() as Promise<AIStatus>;
      })
      .then(setAIStatus)
      .catch(() => setAIStatus({
        configured: false,
        defaultModel: "deepseek-chat",
        proModelAvailable: false,
        keySource: "none",
        canSaveBrowserKey: false
      }));
    navigator.storage?.estimate?.().then((estimate) => {
      if (estimate.usage) setStorage(`${Math.round(estimate.usage / 1024)} KB`);
    });
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  async function updateSettings(patch: Partial<AppSettings>) {
    const current = settings ?? createDefaultSettings();
    await saveSettings({ ...current, ...patch });
  }

  async function updateGameProfile(patch: Partial<GameProfile>) {
    if (!gameProfile) return;
    await db.gameProfile.put({ ...gameProfile, ...patch, updatedAt: nowISO() });
  }

  async function saveDeepSeekKey() {
    if (!apiKeyInput.trim()) {
      showToast("请先输入DeepSeek API Key。", "error");
      return;
    }
    setApiKeySaving(true);
    try {
      const response = await fetch("/api/ai/key", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey: apiKeyInput.trim() })
      });
      const data = (await response.json()) as { configured?: boolean; keySource?: AIStatus["keySource"]; error?: string };
      if (!response.ok || !data.configured) throw new Error(data.error ?? "API Key保存失败");
      setApiKeyInput("");
      setAIStatus((current) => ({
        configured: true,
        defaultModel: current?.defaultModel ?? "deepseek-chat",
        proModelAvailable: true,
        keySource: data.keySource ?? "browser",
        canSaveBrowserKey: current?.canSaveBrowserKey ?? true
      }));
      await updateSettings({ aiEnabled: true });
      showToast(data.keySource === "environment" ? "已使用Netlify环境变量中的DeepSeek Key。" : "DeepSeek Key已加密连接到当前浏览器。", "success");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "API Key保存失败", "error");
    } finally {
      setApiKeySaving(false);
    }
  }

  async function disconnectBrowserKey() {
    try {
      const response = await fetch("/api/ai/key", { method: "DELETE" });
      const data = (await response.json()) as { configured?: boolean; keySource?: AIStatus["keySource"]; error?: string };
      if (!response.ok) throw new Error(data.error ?? "断开连接失败");
      setAIStatus((current) => current ? {
        ...current,
        configured: Boolean(data.configured),
        keySource: data.keySource ?? "none"
      } : current);
      showToast("当前浏览器保存的DeepSeek Key已清除。", "success");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "断开连接失败", "error");
    }
  }

  function exportMarkdown() {
    const markdown = buildMarkdownExport({
      records: records ?? [],
      settings: settings ?? null,
      exportedAt: nowISO(),
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      includeAI: Boolean(settings?.exportIncludeAI),
      includeDrafts: Boolean(settings?.exportIncludeDrafts),
      drafts
    });
    downloadFile(`NEON-ANCHOR-${todayISO()}.md`, markdown, "text/markdown;charset=utf-8");
  }

  function exportJSON() {
    const backup = buildJSONBackup({
      exportedAt: nowISO(),
      settings: settings ?? null,
      dailyRecords: records ?? [],
      aiReports: reports ?? [],
      drafts: drafts ?? [],
      gameProfile: gameProfile ?? null,
      gameProgress,
      rewardEvents,
      userAchievements,
      randomEventHistory,
      bossAttempts,
      toolsUsage,
      storyProgress,
      archetypeProgress,
      relationshipCalibrations
    });
    downloadFile(`NEON-ANCHOR-backup-${todayISO()}.json`, JSON.stringify(backup, null, 2), "application/json;charset=utf-8");
  }

  async function readBackup(file: File) {
    const text = await file.text();
    try {
      const parsed = parseJSONBackup(text);
      setBackupText(text);
      setBackupPreview(parsed);
    } catch {
      showToast("备份文件结构无效或版本不支持。", "error");
    }
  }

  async function restoreBackup() {
    if (!backupPreview) return;
    const result = await importBackup(parseJSONBackup(backupText), conflictMode);
    setBackupPreview(null);
    setBackupText("");
    showToast(`导入完成：${result.imported}条，覆盖${result.overwritten}条，跳过${result.skipped}条。`, "success");
  }

  async function clearAll() {
    if (confirmText !== "清空NEON ANCHOR") {
      showToast("确认文字不匹配。", "error");
      return;
    }
    await Promise.all([
      db.dailyRecords.clear(), db.aiReports.clear(), db.drafts.clear(), db.coachMessages.clear(), db.gameProgress.clear(),
      db.rewardEvents.clear(), db.userAchievements.clear(), db.randomEventHistory.clear(), db.bossAttempts.clear(), db.toolsUsage.clear(),
      db.storyProgress.clear(), db.archetypeProgress.clear(), db.relationshipCalibrations.clear()
    ]);
    await syncGameProgress();
    setConfirmText("");
    showToast("本地记录和AI内容已清空。", "success");
  }

  if (error) return <AppShell title="设置"><DatabaseErrorCard message={error} onRetry={retry} /></AppShell>;
  if (!ready || settings === undefined || !gameProfile) {
    return <AppShell title="设置"><Card>正在读取设置...</Card></AppShell>;
  }

  const current = settings ?? createDefaultSettings();

  return (
    <AppShell title="设置与数据">
      <Card>
        <SectionTitle title="训练设置" />
        <div className="grid gap-4">
          <Field label="开始日期">
            <TextInput type="date" value={current.trainingStartDate} onChange={(event) => updateSettings({ trainingStartDate: event.target.value })} />
          </Field>
          <Field label="推进方式">
            <SelectInput value={current.progressionMode} onChange={(event) => updateSettings({ progressionMode: event.target.value as AppSettings["progressionMode"] })}>
              <option value="completion">按完成次数推进</option>
              <option value="calendar">按自然日期推进</option>
            </SelectInput>
          </Field>
          <Field label="当前训练日校正">
            <TextInput type="number" min={1} value={current.manualTrainingDay ?? ""} onChange={(event) => updateSettings({ manualTrainingDay: event.target.value ? Number(event.target.value) : null })} />
          </Field>
          <Field label="每日目标时间">
            <TextInput type="time" value={current.dailyTargetTime} onChange={(event) => updateSettings({ dailyTargetTime: event.target.value })} />
          </Field>
          <Button variant="danger" onClick={() => updateSettings({ manualTrainingDay: 1 })}>重置课程进度</Button>
        </div>
      </Card>

      <Card>
        <SectionTitle title="游戏化模式" desc="可随时回到简洁训练模式；关闭不会删除等级、奖励或历史记录。" />
        <div className="grid gap-3">
          <Field label="学员代号">
            <TextInput value={gameProfile.codename} maxLength={24} onChange={(event) => updateGameProfile({ codename: event.target.value || "夜航学员" })} />
          </Field>
          <Toggle checked={gameProfile.gamificationEnabled} onChange={(value) => updateGameProfile({ gamificationEnabled: value })} label={gameProfile.gamificationEnabled ? "开启完整游戏化" : "简洁训练模式"} />
          <Toggle checked={gameProfile.storyEnabled} onChange={(value) => updateGameProfile({ storyEnabled: value })} label="显示剧情文本" />
          <Toggle checked={gameProfile.randomEventsEnabled} onChange={(value) => updateGameProfile({ randomEventsEnabled: value })} label="显示每日随机事件" />
          <Toggle checked={gameProfile.achievementPopupEnabled} onChange={(value) => updateGameProfile({ achievementPopupEnabled: value })} label="显示成就弹窗" />
          <Toggle checked={gameProfile.archetypesEnabled} onChange={(value) => updateGameProfile({ archetypesEnabled: value })} label="开启关系原型档案" />
          <Toggle checked={gameProfile.calibrationEnabled} onChange={(value) => updateGameProfile({ calibrationEnabled: value })} label="开启心动对象现实校准舱" />
          <Field label="角色展示偏好" hint="无需填写性别或恋爱取向。">
            <SelectInput value={gameProfile.characterPreference} onChange={(event) => updateGameProfile({ characterPreference: event.target.value as GameProfile["characterPreference"] })}>
              <option value="male">男性角色</option><option value="female">女性角色</option><option value="mixed">混合展示</option>
            </SelectInput>
          </Field>
          <Field label="游戏化动效">
            <SelectInput value={gameProfile.motionMode} onChange={(event) => updateGameProfile({ motionMode: event.target.value as GameProfile["motionMode"] })}>
              <option value="full">完整</option><option value="reduced">减少</option>
            </SelectInput>
          </Field>
          <Toggle checked={gameProfile.soundEnabled} onChange={(value) => updateGameProfile({ soundEnabled: value })} label="剧情音效（默认关闭，不自动播放）" />
          {gameProfile.calibrationEnabled ? <p className="rounded-lg border border-purple-300/20 bg-purple-300/[0.06] p-3 text-xs leading-5 text-slate-400">校准舱档案只保存在本机，默认不会进入AI分析负载。请使用代号，避免填写可识别他人的隐私信息。</p> : null}
        </div>
      </Card>

      <Card>
        <SectionTitle title="AI设置" desc="平台Key保存在Netlify环境变量；手动输入的Key会加密保存在当前浏览器的HttpOnly Cookie中。" />
        <div className="grid gap-3">
          <div className="rounded-lg border border-white/10 bg-white/[0.03] p-3 text-sm text-slate-300">
            API配置状态：{aiStatus?.configured ? "已连接" : "未配置"} · 来源：{aiStatus?.keySource === "environment" ? "Netlify环境变量" : aiStatus?.keySource === "browser" ? "当前浏览器加密Key" : "无"} · API模型：{aiStatus?.defaultModel ?? "deepseek-chat"}
          </div>
          {aiStatus?.keySource === "environment" ? (
            <p className="rounded-lg border border-cyan-300/20 bg-cyan-300/[0.06] p-3 text-xs leading-5 text-cyan-100">
              当前使用部署平台中的 DEEPSEEK_API_KEY。修改Key请前往Netlify站点的环境变量设置，然后重新部署。
            </p>
          ) : (
            <>
              <Field label="DeepSeek API Key">
                <TextInput
                  type="password"
                  value={apiKeyInput}
                  autoComplete="off"
                  placeholder="sk-..."
                  onChange={(event) => setApiKeyInput(event.target.value)}
                />
              </Field>
              <Button onClick={saveDeepSeekKey} disabled={apiKeySaving || aiStatus?.canSaveBrowserKey === false}>
                <KeyRound className="h-4 w-4" /> {apiKeySaving ? "正在连接..." : "加密保存并连接"}
              </Button>
              {aiStatus?.keySource === "browser" ? (
                <Button variant="secondary" onClick={disconnectBrowserKey}>
                  <Unplug className="h-4 w-4" /> 断开当前浏览器Key
                </Button>
              ) : null}
              {aiStatus?.canSaveBrowserKey === false ? (
                <p className="text-xs leading-5 text-orange-200">线上保存浏览器Key需要先在Netlify配置SESSION_SECRET。</p>
              ) : null}
            </>
          )}
          <Toggle checked={current.aiEnabled} onChange={(value) => updateSettings({ aiEnabled: value })} label="启用AI分析" />
          <Toggle checked={current.autoAnalyzeAfterSave} onChange={(value) => updateSettings({ autoAnalyzeAfterSave: value })} label="保存后自动分析" />
          <Field label="默认数据窗口">
            <SelectInput value={current.aiDataWindow} onChange={(event) => updateSettings({ aiDataWindow: Number(event.target.value) as AIWindow })}>
              <option value={1}>今日</option>
              <option value={7}>最近7条记录</option>
              <option value={14}>最近14条记录</option>
            </SelectInput>
          </Field>
          <Field label="周期报告模型">
            <SelectInput value={current.weeklyReportModel} onChange={(event) => updateSettings({ weeklyReportModel: event.target.value as AppSettings["weeklyReportModel"] })}>
              <option value="deepseek-v4-flash">快速分析（deepseek-chat）</option>
              <option value="deepseek-v4-pro">深度推理（deepseek-reasoner）</option>
            </SelectInput>
          </Field>
          <Toggle checked={current.previewBeforeAI} onChange={(value) => updateSettings({ previewBeforeAI: value })} label="分析前总是预览" />
        </div>
      </Card>

      <Card>
        <SectionTitle title="隐私设置" />
        <div className="grid gap-3">
          <Toggle checked={current.allowTodayFreeText} onChange={(value) => updateSettings({ allowTodayFreeText: value })} label="允许发送今日自由文本" />
          <Toggle checked={current.allowRecentFreeText} onChange={(value) => updateSettings({ allowRecentFreeText: value })} label="允许发送最近记录自由文本" />
          <Toggle checked={current.exportIncludeAI} onChange={(value) => updateSettings({ exportIncludeAI: value })} label="导出Markdown包含AI分析" />
          <Toggle checked={current.exportIncludeDrafts} onChange={(value) => updateSettings({ exportIncludeDrafts: value })} label="导出包含草稿" />
          <Button variant="danger" onClick={() => db.coachMessages.clear()}>清空本地AI对话</Button>
          <p className="text-sm text-slate-400">本地数据库占用：{storage}</p>
        </div>
      </Card>

      <Card>
        <SectionTitle title="数据管理" desc="Markdown用于阅读归档，JSON备份用于恢复结构化数据。" />
        <div className="grid gap-2 md:grid-cols-2">
          <Button onClick={exportMarkdown}><Download className="h-4 w-4" /> 导出全部Markdown</Button>
          <Button variant="secondary" onClick={exportJSON}><Download className="h-4 w-4" /> 导出JSON备份</Button>
        </div>
        <div className="mt-4 space-y-3">
          <Field label="导入JSON备份">
            <TextInput type="file" accept="application/json" onChange={(event) => event.target.files?.[0] && readBackup(event.target.files[0])} />
          </Field>
          {backupPreview ? (
            <div className="rounded-lg border border-cyan-300/20 bg-cyan-300/8 p-3 text-sm text-slate-200">
              <p>预览：{backupPreview.dailyRecords.length}条记录，导出时间 {backupPreview.exportedAt}</p>
              <Field label="冲突处理">
                <SelectInput value={conflictMode} onChange={(event) => setConflictMode(event.target.value as ImportConflictMode)}>
                  <option value="skip">跳过已存在日期</option>
                  <option value="overwrite">用导入记录覆盖</option>
                  <option value="newer">保留更新时间较新的记录</option>
                </SelectInput>
              </Field>
              <Button className="mt-3" onClick={restoreBackup}><Upload className="h-4 w-4" /> 恢复备份</Button>
            </div>
          ) : null}
        </div>
      </Card>

      <Card>
        <SectionTitle title="显示设置" />
        <div className="grid gap-3">
          <Field label="动效">
            <SelectInput value={current.animationMode} onChange={(event) => updateSettings({ animationMode: event.target.value as AppSettings["animationMode"] })}>
              <option value="full">完整</option>
              <option value="reduced">减少</option>
            </SelectInput>
          </Field>
          <Field label="字号">
            <SelectInput value={current.fontSizeMode} onChange={(event) => updateSettings({ fontSizeMode: event.target.value as AppSettings["fontSizeMode"] })}>
              <option value="standard">标准</option>
              <option value="large">大</option>
            </SelectInput>
          </Field>
          <Toggle checked={current.highContrast} onChange={(value) => updateSettings({ highContrast: value })} label="高对比模式" />
          <Field label="日期格式">
            <SelectInput value={current.dateFormat} onChange={(event) => updateSettings({ dateFormat: event.target.value as AppSettings["dateFormat"] })}>
              <option value="yyyy-MM-dd">2026-06-18</option>
              <option value="yyyy年MM月dd日">2026年06月18日</option>
            </SelectInput>
          </Field>
        </div>
      </Card>

      <Card className="border-rose-300/30">
        <SectionTitle title="清空全部数据" desc="输入“清空NEON ANCHOR”后才会执行。设置项会保留，记录、AI报告和草稿会清空。" />
        <Field label="确认文字">
          <TextInput value={confirmText} onChange={(event) => setConfirmText(event.target.value)} />
        </Field>
        <Button className="mt-3" variant="danger" onClick={clearAll}>清空本地数据</Button>
      </Card>

      {!online ? (
        <Card>
          <p className="flex items-center gap-2 text-sm text-orange-100"><WifiOff className="h-4 w-4" /> 当前离线，AI分析不可用，本地记录和导出仍可使用。</p>
        </Card>
      ) : null}
    </AppShell>
  );
}
