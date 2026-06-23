export type RelationshipArchetype = {
  id: string;
  familyId: string;
  name: string;
  genderPresentation: "male" | "female";
  ageRange: string;
  summary: string;
  traits: string[];
  strengths: string[];
  limitations: string[];
  relationshipNeeds: string[];
  compatibilityQuestions: string[];
  warningSigns: string[];
  illustration: string;
  visualPromptId: string;
};

const families = [
  { id: "gentle", name: "温和陪伴型", summary: "重视稳定日常与柔和沟通，不依赖强烈拉扯确认关系。", traits: ["情绪稳定", "表达柔和", "重视陪伴"], strengths: ["沟通节奏稳定", "能提供日常支持"], limitations: ["可能不喜欢高强度情绪刺激", "冲突时需要较温和节奏"], needs: ["稳定沟通", "不使用冷战测试", "接受关系中的平淡"], questions: ["双方如何处理冲突节奏？", "平淡时期是否仍能保有连接？"], warnings: ["用温和回避所有重要分歧", "长期不表达真实需要"] },
  { id: "independent", name: "独立事业型", summary: "自主性强、重视效率与独立空间，联系频率不等同于投入质量。", traits: ["自主", "专注", "重视空间"], strengths: ["生活结构清楚", "尊重彼此成长"], limitations: ["忙碌时交流可能下降", "无法长期提供高频陪伴"], needs: ["各自有稳定生活", "直接表达需求", "协商联系预期"], questions: ["低频联系是否仍然清楚一致？", "双方对个人空间的需要是否可协商？"], warnings: ["用忙碌长期回避承诺", "只要求空间却不承担沟通责任"] },
  { id: "expressive", name: "热烈表达型", summary: "主动、直接、情感浓度高，需要观察热烈能否转化为长期一致。", traits: ["主动", "浪漫", "表达直接"], strengths: ["愿意表达欣赏", "互动能量充足"], limitations: ["初期强烈不等于长期可靠", "情绪浓度可能变化"], needs: ["能承接直接表达", "不以冷淡制造控制", "观察言行一致"], questions: ["热烈之外是否有稳定行动？", "边界被提出时能否尊重？"], warnings: ["过快承诺却缺少行动", "用强烈表达越过边界"] },
  { id: "rational", name: "理性慢热型", summary: "进入关系较慢，重视长期观察、可靠性与可验证的行动。", traits: ["慢热", "谨慎", "重视可靠"], strengths: ["承诺前认真评估", "行动相对可预测"], limitations: ["初期反馈较少", "可能不擅长高频情绪表达"], needs: ["不急于确认", "用长期行动积累信任", "清楚表达反馈需要"], questions: ["慢热是否伴随持续投入？", "关键议题上是否愿意沟通？"], warnings: ["长期保持模糊", "以理性为由否定感受"] },
  { id: "explorer", name: "自由探索型", summary: "喜欢体验与变化，重视个人空间，也需要清楚讨论关系边界。", traits: ["好奇", "开放", "喜欢变化"], strengths: ["愿意尝试新体验", "尊重个体差异"], limitations: ["稳定计划可能较少", "生活节奏可能波动"], needs: ["接受变化", "直接讨论边界", "不以控制换安全"], questions: ["自由与承诺如何同时存在？", "计划变化时如何照顾双方？"], warnings: ["把自由当作不负责的理由", "拒绝任何边界协商"] },
  { id: "responsible", name: "责任照顾型", summary: "重视承诺与现实责任，常通过行动而非高浓度语言表达关心。", traits: ["负责", "务实", "行动表达"], strengths: ["愿意承担现实责任", "长期行动较稳定"], limitations: ["可能不擅长复杂情绪表达", "容易承担过多"], needs: ["认可行动型表达", "共同承担现实责任", "练习表达感受"], questions: ["照顾是否尊重对方自主？", "责任如何公平分配？"], warnings: ["以照顾为名控制", "累积负担却拒绝沟通"] },
  { id: "creative", name: "创意感受型", summary: "感受丰富、重视精神交流，对氛围敏感，也需要观察现实执行力。", traits: ["感受丰富", "创意强", "氛围敏锐"], strengths: ["精神交流深入", "能觉察细腻感受"], limitations: ["情绪波动可能明显", "现实执行力需要观察"], needs: ["尊重创作与独处", "能表达感受", "把想法落到行动"], questions: ["感受能否转化为清楚表达？", "现实承诺是否能够兑现？"], warnings: ["把戏剧性当作深度", "持续用情绪代替行动"] },
  { id: "social", name: "社交活力型", summary: "社交圈较大、喜欢活动，关系需要建立在信任与清楚边界上。", traits: ["外向", "友善", "活动丰富"], strengths: ["能带动共同体验", "连接资源丰富"], limitations: ["社交频率可能让敏感者不安", "独处节奏可能不同"], needs: ["保持自己的生活", "沟通社交边界", "不把正常社交视为威胁"], questions: ["社交边界是否清楚一致？", "双方是否都有独立支持网络？"], warnings: ["用社交制造嫉妒", "忽视已协商的关系边界"] }
] as const;

export const relationshipArchetypes: RelationshipArchetype[] = families.flatMap((family) =>
  (["female", "male"] as const).map((gender) => ({
    id: `${family.id}-${gender}`,
    familyId: family.id,
    name: family.name,
    genderPresentation: gender,
    ageRange: "24-32",
    summary: family.summary,
    traits: [...family.traits],
    strengths: [...family.strengths],
    limitations: [...family.limitations],
    relationshipNeeds: [...family.needs],
    compatibilityQuestions: [...family.questions],
    warningSigns: [...family.warnings],
    illustration: `/characters/${family.id}-${gender}/portrait.webp`,
    visualPromptId: `${family.id}-${gender}`
  }))
);
