export type ProgressionLevel = {
  level: number;
  title: string;
  description: string;
  conditions: string[];
};

export const progressionLevels: ProgressionLevel[] = [
  { level: 0, title: "信号漂流者", description: "关系核心刚刚启动，系统仍在寻找稳定能源。", conditions: ["首次进入应用"] },
  { level: 1, title: "独行学徒", description: "开始具备短时间独处和观察冲动的能力。", conditions: ["完成5次正式训练", "完成3次独立行动", "完成至少1次无输入训练"] },
  { level: 2, title: "核心修复者", description: "情绪仍然存在，但开始不再直接决定行为。", conditions: ["完成15次正式训练", "成功延迟冲动5次", "完成8次独立行动"] },
  { level: 3, title: "边界守卫者", description: "开始能够在关系中保留自己。", conditions: ["完成30次正式训练", "完成3次成熟表达", "保持边界2次", "完成1次清晰请求或拒绝"] },
  { level: 4, title: "关系领航员", description: "能够主动连接，同时观察关系是否互惠。", conditions: ["完成45次正式训练", "完成5次健康连接", "完成3次非确认型主动联系", "最近记录中减少反复查看与焦虑追发"] },
  { level: 5, title: "双向航行者", description: "具备进入、维持、识别和退出稳定关系的基础能力。", conditions: ["完成60次正式训练", "完成最终Boss", "完成1次关系现实评估", "制定长期训练规则"] }
];

export const getProgressionLevel = (level: number) => progressionLevels[Math.max(0, Math.min(5, level))];
