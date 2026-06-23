"use client";

import { X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, SectionTitle } from "@/components/ui/Card";

export function AIPreviewDrawer({
  open,
  payload,
  loading,
  error,
  onClose,
  onConfirm
}: {
  open: boolean;
  payload: unknown;
  loading: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: () => void;
}) {
  if (!open) return null;
  const preview = payload as {
    dateRange?: { startDate: string; endDate: string };
    structuredFieldCount?: number;
    includesFreeText?: boolean;
    redactions?: string[];
    gamificationContext?: { currentChapter: number; currentTrainingDay: number; currentBoss: string | null; calibrationActive: boolean };
  };
  return (
    <div className="fixed inset-0 z-40 flex items-end bg-black/60 p-0 md:items-center md:justify-center md:p-4">
      <Card className="max-h-[88vh] w-full overflow-auto rounded-b-none md:max-w-2xl md:rounded-lg">
        <div className="mb-4 flex items-center justify-between gap-3">
          <SectionTitle title="本次将发送给DeepSeek的数据" />
          <button onClick={onClose} className="rounded-lg p-2 text-slate-300 hover:bg-white/5" aria-label="关闭">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="grid gap-2 text-sm text-slate-200">
          <p>日期范围：{preview.dateRange?.startDate || "未记录"} 至 {preview.dateRange?.endDate || "未记录"}</p>
          <p>结构化字段数量：{preview.structuredFieldCount ?? 0}</p>
          <p>是否包含自由文本：{preview.includesFreeText ? "是" : "否"}</p>
          <p>脱敏项目：{preview.redactions?.join("；")}</p>
          {preview.gamificationContext ? <p>游戏化上下文：第{preview.gamificationContext.currentChapter}章 / Day {preview.gamificationContext.currentTrainingDay} / 当前挑战 {preview.gamificationContext.currentBoss ?? "无"} / 校准舱{preview.gamificationContext.calibrationActive ? "已启用（不发送档案正文）" : "未启用"}</p> : null}
        </div>
        <details className="mt-4 rounded-lg border border-white/10 bg-black/30 p-3">
          <summary className="cursor-pointer text-sm text-cyan-100">实际JSON预览</summary>
          <pre className="mt-3 max-h-72 overflow-auto whitespace-pre-wrap text-xs leading-5 text-slate-300">
            {JSON.stringify(payload, null, 2)}
          </pre>
        </details>
        {error ? <p className="mt-3 rounded-lg border border-rose-300/30 bg-rose-400/10 p-3 text-sm text-rose-100">{error}</p> : null}
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button variant="ghost" onClick={onClose} disabled={loading}>
            取消
          </Button>
          <Button onClick={onConfirm} disabled={loading}>
            {loading ? "分析中..." : "确认并分析"}
          </Button>
        </div>
      </Card>
    </div>
  );
}
