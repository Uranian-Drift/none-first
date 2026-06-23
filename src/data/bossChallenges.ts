export type BossChallenge = {
  id: string;
  chapterNumber: number;
  title: string;
  condition: string;
  successCriterion: string;
  preparation: string;
};

export const bossChallenges: BossChallenge[] = [
  { id: "boss-silent-echo", chapterNumber: 1, title: "静默回声", condition: "完成15分钟无输入训练。", successCriterion: "记录开始前和结束后的情绪强度。", preparation: "关闭非必要输入，提前选好安全、可停留的地点。" },
  { id: "boss-delayed-signal", chapterNumber: 2, title: "延迟信号", condition: "发出正常消息后30分钟不反复查看。", successCriterion: "记录查看冲动和最终结果。", preparation: "先安排一个30分钟内可完成的现实动作。" },
  { id: "boss-low-energy", chapterNumber: 3, title: "低能量运转", condition: "低状态下完成10分钟最低行动。", successCriterion: "完成预先定义的最低动作，不要求表现优秀。", preparation: "把动作缩小到无需等待状态变好也能开始。" },
  { id: "boss-half-day", chapterNumber: 4, title: "半日独行", condition: "完成至少4小时有结构的独处安排。", successCriterion: "包含身体、行动和休息三个模块。", preparation: "提前写下三个模块的开始时间与最低标准。" },
  { id: "boss-real-preference", chapterNumber: 5, title: "真实偏好", condition: "向他人表达一个真实偏好。", successCriterion: "不迎合、不攻击、不过度解释。", preparation: "用“我更希望……”开头，只说明必要背景。" },
  { id: "boss-boundary-protocol", chapterNumber: 6, title: "边界协议", condition: "完成一次合理拒绝、提出请求或停止过度解释。", successCriterion: "表达清楚，并允许对方有不同反应。", preparation: "先写一句事实、一句需要和一个可执行请求。" },
  { id: "boss-mutual-invite", chapterNumber: 7, title: "双向邀请", condition: "向合适的成年人发起一次低压力、时间明确的现实邀约。", successCriterion: "完成邀约表达，不以对方是否接受为成功标准。", preparation: "明确活动、时间和对方可以拒绝的空间。" },
  { id: "boss-reality-calibration", chapterNumber: 8, title: "现实校准", condition: "完成一次完整关系现实评估。", successCriterion: "区分事实、投射、互惠、不匹配、可控行动与停止投入条件。", preparation: "校准完成本身就是成功，不以获得任何具体对象为结果。" }
];

export const getBossForChapter = (chapter: number) => bossChallenges.find((boss) => boss.chapterNumber === chapter)!;
