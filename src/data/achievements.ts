import type { AchievementDefinition } from "@/types/gamification";

export const achievements: AchievementDefinition[] = [
  { id: "first-log", title: "信号已记录", description: "完成第一条正式训练记录。", core: "emotion", hidden: false },
  { id: "quiet-five", title: "五分钟静默", description: "完成至少5分钟无输入训练。", core: "solitude", hidden: false },
  { id: "quiet-fifteen", title: "静默环稳定", description: "完成至少15分钟无输入训练。", core: "solitude", hidden: false },
  { id: "three-actions", title: "行动轨道", description: "完成3次独立行动。", core: "action", hidden: false },
  { id: "low-energy-action", title: "低能量仍可运行", description: "在较高逃避感下仍完成最低行动。", core: "action", hidden: false },
  { id: "name-emotion", title: "命名信号", description: "同时记录情绪关键词与身体感觉。", core: "emotion", hidden: false },
  { id: "delay-five", title: "延迟不是压抑", description: "成功延迟一次联系冲动至少5分钟。", core: "emotion", hidden: false },
  { id: "see-need", title: "看见需要", description: "识别一次联系冲动背后的真实需要。", core: "expression", hidden: false },
  { id: "mature-expression", title: "清晰表达", description: "完成一次成熟表达草稿。", core: "expression", hidden: false },
  { id: "boundary-kept", title: "边界在线", description: "记录一次真实的边界保持。", core: "expression", hidden: false },
  { id: "healthy-connection", title: "双向信号", description: "完成一次非寻求确认目的的健康连接。", core: "relationship", hidden: false },
  { id: "no-anxious-followup", title: "允许未知", description: "发生连接后没有因焦虑追发。", core: "relationship", hidden: false },
  { id: "accept-difference", title: "允许不同", description: "完成一次不以控制结果为目标的表达或请求。", core: "relationship", hidden: false },
  { id: "exit-projection", title: "退出幻象", description: "识别一次理想化，并记录事实或需要。", core: "emotion", hidden: false },
  { id: "dual-navigator", title: "双向航行者", description: "完成60次正式训练。", core: "relationship", hidden: false }
];
