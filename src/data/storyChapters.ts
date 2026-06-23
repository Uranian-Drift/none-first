export type StoryChapter = {
  id: string;
  chapterNumber: number;
  title: string;
  subtitle: string;
  dayRange: [number, number];
  academy: string[];
  intro: string;
  outro: string;
  unlockCondition: string;
  themeColor: string;
  visualKey: string;
  reward: { memoryFragments: number; navigationPermissions: number };
  bossId: string;
};

export const storyChapters: StoryChapter[] = [
  { id: "chapter-1", chapterNumber: 1, title: "失控信号", subtitle: "识别自动反应", dayRange: [1, 7], academy: ["静默院"], intro: "夜航城没有失去信号。你的系统只是习惯把外部回应当作唯一电源。先观察，不急着切断任何连接。", outro: "你开始看见冲动与行动之间，仍有一小段可以选择的距离。", unlockCondition: "首次进入训练", themeColor: "#315CFF", visualKey: "silent-ring", reward: { memoryFragments: 3, navigationPermissions: 1 }, bossId: "boss-silent-echo" },
  { id: "chapter-2", chapterNumber: 2, title: "无声区域", subtitle: "在无人回应时维持运行", dayRange: [8, 14], academy: ["静默院", "秩序院"], intro: "外部输入暂时变弱。今天不是证明自己不需要任何人，而是练习在等待中仍保有生活。", outro: "无声不再等同于被抛下，它也可以是系统重新校准的空间。", unlockCondition: "完成第7训练日", themeColor: "#247BFF", visualKey: "quiet-zone", reward: { memoryFragments: 4, navigationPermissions: 1 }, bossId: "boss-delayed-signal" },
  { id: "chapter-3", chapterNumber: 3, title: "能量戒断", subtitle: "重建行动能源", dayRange: [15, 21], academy: ["秩序院"], intro: "旧能源无法持续供电。新的稳定来自可重复的小行动，而不是某一次被回应的兴奋。", outro: "你开始用行动为自己供能，即使状态并不完美。", unlockCondition: "完成第14训练日", themeColor: "#00A7FF", visualKey: "energy-rail", reward: { memoryFragments: 5, navigationPermissions: 1 }, bossId: "boss-low-energy" },
  { id: "chapter-4", chapterNumber: 4, title: "核心重启", subtitle: "完成独处稳定性测试", dayRange: [22, 30], academy: ["静默院", "秩序院", "镜像院"], intro: "五个模块第一次共同上线。稳定不是毫无波动，而是波动出现时仍能照顾身体、行动与休息。", outro: "核心已经能独立维持，但真实连接仍需要新的协议。", unlockCondition: "完成第21训练日", themeColor: "#735CFF", visualKey: "core-restart", reward: { memoryFragments: 6, navigationPermissions: 1 }, bossId: "boss-half-day" },
  { id: "chapter-5", chapterNumber: 5, title: "他者坐标", subtitle: "从确认转向观察", dayRange: [31, 37], academy: ["契约院"], intro: "重新进入人群时，观察的不只是别人是否喜欢你，也包括你是否自在、对方是否清楚而互惠。", outro: "他者不再只是回应来源，而是拥有边界与选择的真实成年人。", unlockCondition: "完成第30训练日", themeColor: "#14C8B0", visualKey: "other-coordinates", reward: { memoryFragments: 7, navigationPermissions: 1 }, bossId: "boss-real-preference" },
  { id: "chapter-6", chapterNumber: 6, title: "边界协议", subtitle: "表达而不失去自己", dayRange: [38, 44], academy: ["契约院"], intro: "清楚表达不是控制结果。你负责说出需要，也允许对方拥有不同反应。", outro: "边界不再是一堵墙，而是一份让双方都能辨认的协议。", unlockCondition: "完成第37训练日", themeColor: "#20D7A7", visualKey: "boundary-protocol", reward: { memoryFragments: 8, navigationPermissions: 1 }, bossId: "boss-boundary-protocol" },
  { id: "chapter-7", chapterNumber: 7, title: "真实连接", subtitle: "识别双向信号", dayRange: [45, 51], academy: ["镜像院", "契约院"], intro: "真正的连接不靠一方不断追赶。发出清楚邀请，然后观察两条轨道是否都在靠近。", outro: "你学会把一次回应放回长期一致性中理解。", unlockCondition: "完成第44训练日", themeColor: "#9A5CFF", visualKey: "mutual-signal", reward: { memoryFragments: 9, navigationPermissions: 1 }, bossId: "boss-mutual-invite" },
  { id: "chapter-8", chapterNumber: 8, title: "双向航行", subtitle: "准备进入真实关系", dayRange: [52, 60], academy: ["静默院", "秩序院", "镜像院", "契约院"], intro: "两条轨道都需要主动靠近，也都保留改变方向的权利。最终测试不是获得谁，而是看清事实后做出自己的选择。", outro: "你没有获得一个完美对象。你获得了进入真实关系的能力。", unlockCondition: "完成第51训练日", themeColor: "#22D3B6", visualKey: "dual-navigation", reward: { memoryFragments: 12, navigationPermissions: 2 }, bossId: "boss-reality-calibration" }
];

export function getChapterForDay(day: number): StoryChapter {
  return storyChapters.find((chapter) => day >= chapter.dayRange[0] && day <= chapter.dayRange[1]) ?? storyChapters.at(-1)!;
}
