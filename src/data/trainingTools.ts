import type { CoreKey } from "@/types/gamification";

export type TrainingTool = { id: string; name: string; core: CoreKey; duration: string; description: string; steps: string[] };

export const trainingTools: TrainingTool[] = [
  { id: "delay-timer", name: "延迟计时器", core: "emotion", duration: "10-30分钟", description: "把冲动与行动分开，让下一步重新成为选择。", steps: ["记录当前冲动强度", "设定结束时间", "结束后再决定是否行动"] },
  { id: "emotion-namer", name: "情绪命名卡", core: "emotion", duration: "3分钟", description: "从身体、情绪和需要三个层面描述当下。", steps: ["身体哪里最明显", "选出两个情绪词", "写下此刻真正需要"] },
  { id: "fact-projection", name: "事实投射分离器", core: "emotion", duration: "8分钟", description: "把已知事实与大脑补完的故事分开。", steps: ["列出可验证事实", "列出自己的解释", "补充三个中性可能"] },
  { id: "need-translator", name: "需要翻译器", core: "expression", duration: "5分钟", description: "把指责或讨好翻译成可表达的需要。", steps: ["删去对他人的评判", "保留自己的感受", "写成具体、可拒绝的请求"] },
  { id: "mature-expression", name: "成熟表达模板", core: "expression", duration: "5分钟", description: "用事实、感受、需要和请求组织一次表达。", steps: ["当……发生时", "我感到……", "我希望/请求……"] },
  { id: "boundary-line", name: "边界短句库", core: "expression", duration: "2分钟", description: "用清楚、克制的短句减少过度解释。", steps: ["谢谢你想到我", "这次我不能答应", "我可以提供的范围是……"] },
  { id: "reciprocity-check", name: "互惠观察表", core: "relationship", duration: "10分钟", description: "观察主动、投入、一致性和边界尊重，而不是计算匹配分。", steps: ["记录双方主动行为", "记录长期一致性", "写下仍然未知的信息"] },
  { id: "minimum-action", name: "最低行动启动器", core: "action", duration: "10分钟", description: "低状态下只执行预先定义的最低动作。", steps: ["把任务缩小到10分钟", "移除一个启动障碍", "完成即停止或自愿继续"] }
];
