import type { CoreKey, RandomTrainingEvent } from "@/types/gamification";

type EventSeed = { title: string; scenario: string; core: CoreKey; days: [number, number] };

const seeds: EventSeed[] = [
  { title: "信号延迟", scenario: "你向一个在意的人发出消息，两小时没有收到回应。", core: "emotion", days: [1, 60] },
  { title: "周末静默", scenario: "周末开始了，暂时没有人主动联系你。", core: "solitude", days: [1, 30] },
  { title: "冷却中的回应", scenario: "对方的语气比前几天冷淡，你还不知道原因。", core: "emotion", days: [15, 60] },
  { title: "他人的恋爱动态", scenario: "你看到朋友分享新的亲密关系，心里出现比较。", core: "emotion", days: [1, 60] },
  { title: "全部心事", scenario: "你很想一次性把所有心事发给同一个人。", core: "expression", days: [15, 60] },
  { title: "简短回复", scenario: "你发出一段认真表达，只收到一句简短回复。", core: "relationship", days: [20, 60] },
  { title: "约会后回放", scenario: "一次见面结束后，你不断回想每个细节。", core: "emotion", days: [31, 60] },
  { title: "请求被拒绝", scenario: "你提出的一个合理请求被拒绝了。", core: "expression", days: [31, 60] },
  { title: "外部社交", scenario: "你看到在意的人与其他成年人自然互动。", core: "relationship", days: [31, 60] },
  { title: "取消自己的计划", scenario: "对方临时有空，你想取消原计划去配合。", core: "action", days: [22, 60] },
  { title: "不同观点", scenario: "对方表达了与你明显不同的观点。", core: "relationship", days: [31, 60] },
  { title: "冷淡测试", scenario: "你想故意变冷淡，看看对方会不会来追问。", core: "expression", days: [31, 60] },
  { title: "解释过载", scenario: "你担心被误解，准备发送一大段补充说明。", core: "expression", days: [20, 60] },
  { title: "立刻确认", scenario: "一次愉快互动后，你很想立刻确认关系。", core: "relationship", days: [38, 60] },
  { title: "唯一理解者", scenario: "你开始觉得这个人可能是唯一真正理解你的人。", core: "emotion", days: [20, 60] },
  { title: "深夜输入", scenario: "深夜情绪上升，你习惯性打开社交软件寻找回应。", core: "solitude", days: [1, 30] },
  { title: "空档十分钟", scenario: "计划之间出现十分钟空档，你立刻想用信息流填满。", core: "solitude", days: [1, 21] },
  { title: "低状态启动", scenario: "今天状态很低，但仍有一项现实任务需要推进。", core: "action", days: [15, 44] },
  { title: "等待完美状态", scenario: "你告诉自己等情绪完全平静后再开始行动。", core: "action", days: [8, 44] },
  { title: "临时邀约", scenario: "朋友临时邀约，与你原本的休息安排冲突。", core: "expression", days: [31, 60] },
  { title: "表达偏好", scenario: "一起做决定时，你发现自己的偏好与对方不同。", core: "expression", days: [31, 60] },
  { title: "已读之后", scenario: "消息显示已读，但对方暂时没有回应。", core: "emotion", days: [15, 60] },
  { title: "主动次数", scenario: "你开始计算最近几次是不是都是自己先联系。", core: "relationship", days: [31, 60] },
  { title: "倾诉之前", scenario: "你很想倾诉，但不确定对方此刻是否有空间。", core: "relationship", days: [31, 60] },
  { title: "边界后的不安", scenario: "你说出边界后，担心对方因此不再喜欢你。", core: "expression", days: [38, 60] },
  { title: "计划落空", scenario: "一次约定被取消，你的下午突然空了下来。", core: "action", days: [22, 60] },
  { title: "模糊承诺", scenario: "对方说以后再约，但没有给出具体时间。", core: "relationship", days: [38, 60] },
  { title: "热烈开场", scenario: "刚认识的人表达得很热烈，你迅速开始想象未来。", core: "emotion", days: [31, 60] },
  { title: "关系降温", scenario: "一段互动自然降温，你想用更多投入把它拉回来。", core: "relationship", days: [38, 60] },
  { title: "停止条件", scenario: "一段长期模糊的关系持续消耗你，但你没有设定观察期限。", core: "relationship", days: [45, 60] }
];

function choices(title: string) {
  return [
    { id: "react", label: "立刻采取能获得回应的行动", shortTermEffect: "可能迅速降低不确定感。", reinforcedPattern: "容易强化只有外部回应才能稳定的行为链。", steadierAlternative: `先记录“${title}”带来的冲动强度，再给自己一段决定时间。` },
    { id: "suppress", label: "强迫自己完全不在意", shortTermEffect: "表面上避开了行动。", reinforcedPattern: "可能把真实需要一起压下，之后以更强形式返回。", steadierAlternative: "承认在意，同时把感受、需要与行动分开处理。" },
    { id: "choose", label: "区分事实、解释和可控行动", shortTermEffect: "不一定立刻消除不安，但能恢复选择感。", reinforcedPattern: "强化观察、延迟和清楚表达的稳定路径。", steadierAlternative: "列出三个中性解释，完成一个原计划动作后再决定。" }
  ];
}

export const randomEvents: RandomTrainingEvent[] = seeds.map((seed, index) => ({
  id: `event-${String(index + 1).padStart(2, "0")}`,
  title: seed.title,
  scenario: seed.scenario,
  choices: choices(seed.title),
  linkedCore: seed.core,
  reward: { type: "memory_fragment", amount: 2 },
  minimumDay: seed.days[0],
  maximumDay: seed.days[1],
  cooldownDays: 7
}));
