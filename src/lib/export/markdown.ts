import type { AppSettings, DailyRecord, Draft } from "@/types/domain";
import { metricExplanations } from "@/lib/scoring";

function value(input: unknown): string {
  if (input === null || input === undefined || input === "") return "未记录";
  if (typeof input === "boolean") return input ? "是" : "否";
  if (Array.isArray(input)) return input.length ? input.map(value).join("、") : "未记录";
  return String(input);
}

export function escapeMarkdown(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/`/g, "\\`")
    .replace(/\*/g, "\\*")
    .replace(/_/g, "\\_")
    .replace(/\[/g, "\\[")
    .replace(/\]/g, "\\]")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function quote(text: string): string {
  if (!text.trim()) return "> 未记录";
  return text
    .split(/\r?\n/)
    .map((line) => `> ${escapeMarkdown(line) || " "}`)
    .join("\n");
}

export function buildMarkdownExport(input: {
  records: DailyRecord[];
  settings: AppSettings | null;
  exportedAt: string;
  timezone: string;
  includeAI: boolean;
  includeDrafts: boolean;
  drafts?: Draft[];
}): string {
  const today = input.exportedAt.slice(0, 10);
  const records = [...input.records].filter((record) => record.date <= today).sort((a, b) => a.date.localeCompare(b.date));
  const completed = records.filter((record) => record.completedAt).length;
  const minutes = records.reduce((sum, record) => sum + (record.exposure.actualMinutes || 0), 0);
  const latest = records.at(-1);
  const recent = records.slice(-7);
  const recentCompletion = recent.length
    ? `${Math.round((recent.filter((record) => record.completedAt).length / recent.length) * 100)}%`
    : "数据不足";

  const lines: string[] = [
    "---",
    "app: NEON ANCHOR",
    "schema_version: 1",
    `exported_at: ${input.exportedAt}`,
    `timezone: ${input.timezone}`,
    `record_count: ${records.length}`,
    `current_training_day: ${latest?.trainingDay ?? 1}`,
    "---",
    "# NEON ANCHOR 情绪自主与关系训练记录",
    "## 总览",
    `- 导出时间：${input.exportedAt}`,
    `- 记录总数：${records.length}`,
    `- 已完成训练数：${completed}`,
    `- 累计训练分钟：${minutes}`,
    `- 当前训练阶段：${value(latest?.phase)}`,
    `- 最近7条记录完成率：${recentCompletion}`,
    "## 本地指标说明",
    `- 孤独暴露得分：${metricExplanations.exposureScore}`,
    `- 自我推进得分：${metricExplanations.selfDirectionScore}`,
    `- 冲动调节得分：${metricExplanations.urgeRegulationScore}`,
    `- 关系平衡得分：${metricExplanations.relationshipBalanceScore}`,
    `- 依赖激活指数：${metricExplanations.dependencyActivationIndex}`,
    "## 目录",
    ...records.map((record) => `- ${record.date}`)
  ];

  for (const record of records) {
    lines.push(
      "---",
      `## ${record.date}｜第${record.trainingDay}训练日`,
      "### 今日训练",
      `- 阶段：${value(record.phase)}`,
      `- 训练主题：${value(record.curriculumTitle)}`,
      `- 是否完成：${value(Boolean(record.completedAt))}`,
      `- 实际分钟：${value(record.exposure.actualMinutes)}`,
      "### 孤独暴露",
      `- 开始前强度：${value(record.exposure.lonelinessBefore)}`,
      `- 结束后强度：${value(record.exposure.lonelinessAfter)}`,
      `- 情绪关键词：${value(record.exposure.emotionKeywords)}`,
      `- 身体感觉：${value(record.exposure.bodySensations)}`,
      `- 第一次逃离冲动：${value(record.exposure.firstEscapeUrgeMinute)}`,
      `- 观察：${value(escapeMarkdown(record.exposure.notes))}`,
      "### 独立行动",
      `- 是否完成：${value(record.independentAction.done)}`,
      `- 类型：${value(record.independentAction.category)}`,
      `- 内容：${value(escapeMarkdown(record.independentAction.content))}`,
      `- 时长：${value(record.independentAction.durationMinutes)}`,
      `- 逃避程度：${value(record.independentAction.avoidanceLevel)}`,
      "### 连接行为",
      `- 是否发生：${value(record.connection.occurred)}`,
      `- 类型：${value(record.connection.type)}`,
      `- 目的：${value(record.connection.purpose)}`,
      `- 关系类别：${value(record.connection.relationshipCategory)}`,
      `- 回应依赖：${value(record.connection.responseDependence)}`,
      `- 是否反复查看：${value(record.connection.checkedRepeatedly)}`,
      `- 是否因焦虑追发：${value(record.connection.sentFollowUpFromAnxiety)}`,
      "### 表达训练",
      `- 感受：${value(escapeMarkdown(record.expression.feeling))}`,
      `- 需要：${value(escapeMarkdown(record.expression.need))}`,
      `- 旧模式：${value(escapeMarkdown(record.expression.oldPattern))}`,
      `- 成熟表达：${value(escapeMarkdown(record.expression.matureExpression))}`,
      "### 调节记录",
      `- 联系冲动前：${value(record.regulation.contactUrgeBefore)}`,
      `- 联系冲动后：${value(record.regulation.contactUrgeAfter)}`,
      `- 延迟分钟：${value(record.regulation.delayedMinutes)}`,
      `- 延迟是否成功：${value(record.regulation.delaySucceeded)}`,
      `- 是否出现理想化：${value(record.regulation.idealizationOccurred)}`,
      `- 是否寻求确认：${value(record.regulation.reassuranceSeekingOccurred)}`,
      `- 是否保持边界：${value(record.regulation.boundaryKept)}`,
      "### 本地指标",
      `- 孤独暴露得分：${value(record.localMetrics?.exposureScore)}`,
      `- 自我推进得分：${value(record.localMetrics?.selfDirectionScore)}`,
      `- 冲动调节得分：${value(record.localMetrics?.urgeRegulationScore)}`,
      `- 关系平衡得分：${value(record.localMetrics?.relationshipBalanceScore)}`,
      `- 依赖激活指数：${value(record.localMetrics?.dependencyActivationIndex)}`,
      "### 今日总结",
      quote(record.summary)
    );

    if (input.includeAI && record.aiAnalysis) {
      const ai = record.aiAnalysis;
      lines.push(
        "### AI复盘",
        `- 模型：${ai.model}`,
        `- 数据窗口：${ai.dataWindow.startDate} 至 ${ai.dataWindow.endDate}，${ai.dataWindow.recordCount}条`,
        `- 置信度：${ai.confidence}`,
        `- 核心结论：${escapeMarkdown(ai.headline)}`,
        `- 行为倾向：${ai.tendency}`,
        `- 行为链：${ai.behaviorLoop ? Object.values(ai.behaviorLoop).map(escapeMarkdown).join(" → ") : "未记录"}`,
        `- 进步信号：${value(ai.progressSignals.map(escapeMarkdown))}`,
        `- 注意信号：${value(ai.attentionSignals.map(escapeMarkdown))}`,
        `- 行动建议：${value(ai.actions.map((action) => escapeMarkdown(action.title)))}`,
        `- 反思问题：${escapeMarkdown(ai.reflectionQuestion)}`
      );
    }
  }

  if (input.includeDrafts && input.drafts?.length) {
    lines.push("---", "## 草稿");
    for (const draft of input.drafts) {
      lines.push(`### ${draft.date}`, quote(draft.value.summary));
    }
  }

  return `\uFEFF${lines.join("\n")}\n`;
}
