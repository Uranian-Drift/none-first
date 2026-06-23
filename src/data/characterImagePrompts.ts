export type CharacterImagePrompt = { id: string; zh: string; en: string };

const promptBases = [
  ["gentle", "温和陪伴型，情绪稳定，柔和但有清楚边界", "gentle companion archetype, emotionally steady, warm with clear boundaries"],
  ["independent", "独立事业型，自主专注，重视效率与个人空间", "independent career-focused archetype, autonomous, focused, values personal space"],
  ["expressive", "热烈表达型，主动直接，富有活力但不过度戏剧化", "expressive archetype, proactive and direct, energetic without melodrama"],
  ["rational", "理性慢热型，克制可靠，重视长期观察", "rational slow-to-warm archetype, restrained, dependable, observant"],
  ["explorer", "自由探索型，好奇开放，重视变化与边界协商", "free explorer archetype, curious, open, values change and negotiated boundaries"],
  ["responsible", "责任照顾型，沉稳务实，通过行动表达关心", "responsible caregiver archetype, grounded, practical, shows care through actions"],
  ["creative", "创意感受型，感受丰富，对氛围敏锐，保有现实感", "creative sensitive archetype, emotionally nuanced, atmosphere-aware, grounded"],
  ["social", "社交活力型，开放友善，有自己的社交边界", "socially vibrant archetype, open, friendly, with clear social boundaries"]
] as const;

export const characterImagePrompts: CharacterImagePrompt[] = promptBases.flatMap(([id, zh, en]) =>
  (["female", "male"] as const).map((gender) => ({
    id: `${id}-${gender}`,
    zh: `原创虚构成年${gender === "female" ? "女性" : "男性"}角色，28岁，中国都市成年人，${zh}，自然健康体型，现代城市服装，轻赛博朋克夜航城背景，青紫霓虹边缘光，半写实游戏立绘，克制表情，不暴露，无真人和明星参考，无文字。`,
    en: `Original fictional 28-year-old Chinese urban adult ${gender}, ${en}, natural healthy build, contemporary city clothing, subtle cyberpunk Night Voyage City background, cyan and violet rim light, semi-realistic game portrait, restrained expression, non-revealing, no real-person or celebrity reference, no text.`
  }))
);
