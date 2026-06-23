export type TrainingPhase =
  | "建立独处安全感"
  | "降低即时刺激依赖"
  | "建立内在秩序"
  | "稳定性测试"
  | "恢复轻连接能力"
  | "表达与边界"
  | "稳定亲密能力"
  | "筛选与长期稳定"
  | "持续训练";

export type ProgressionMode = "completion" | "calendar";
export type AIWindow = 1 | 7 | 14;
export type AnimationMode = "full" | "reduced";
export type FontSizeMode = "standard" | "large";
export type DateFormatMode = "yyyy-MM-dd" | "yyyy年MM月dd日";

export type CurriculumDay = {
  day: number;
  phase: TrainingPhase;
  title: string;
  objective: string;
  estimatedMinutes: number;
  instruction: string;
  successCriterion: string;
  reflectionPrompt: string;
};

export type AIAnalysis = {
  version: string;
  analysisDate: string;
  model: "deepseek-v4-flash" | "deepseek-v4-pro";
  dataWindow: {
    startDate: string;
    endDate: string;
    recordCount: number;
  };
  confidence: "low" | "medium" | "high";
  headline: string;
  briefValidation: string;
  tendency:
    | "reassurance_seeking"
    | "avoidance"
    | "balanced"
    | "mixed"
    | "insufficient_data";
  observations: Array<{
    evidence: string;
    interpretation: string;
    confidence: "low" | "medium" | "high";
  }>;
  behaviorLoop: {
    trigger: string;
    thought: string;
    urge: string;
    action: string;
    shortTermReward: string;
    longTermCost: string;
  } | null;
  progressSignals: string[];
  attentionSignals: string[];
  actions: Array<{
    title: string;
    durationMinutes: number;
    trigger: string;
    instruction: string;
    successCriterion: string;
  }>;
  reflectionQuestion: string;
  weeklyFocus: string;
  safety: {
    level: "none" | "support" | "urgent";
    message: string;
  };
  sourceHash: string;
  createdAt: string;
  usage?: {
    promptTokens?: number;
    completionTokens?: number;
    totalTokens?: number;
  };
  gameFeedback?: {
    chapterMessage: string;
    coreMostImproved: "solitude" | "action" | "emotion" | "expression" | "relationship" | null;
    suggestedToolId: string | null;
    bossPreparation: string | null;
  };
};

export type DailyRecord = {
  id: string;
  date: string;
  trainingDay: number;
  phase: string;
  curriculumTitle: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  isSupplement?: boolean;
  exposure: {
    done: boolean;
    plannedMinutes: number;
    actualMinutes: number;
    mode: "sitting" | "walking" | "other";
    lonelinessBefore: number | null;
    lonelinessAfter: number | null;
    emotionKeywords: string[];
    bodySensations: string[];
    firstEscapeUrgeMinute: number | null;
    notes: string;
  };
  independentAction: {
    done: boolean | null;
    category: "work" | "study" | "exercise" | "life" | "creative" | "other";
    content: string;
    durationMinutes: number;
    avoidanceLevel: number | null;
  };
  connection: {
    occurred: boolean;
    type: "greeting" | "chat" | "offline" | "request" | "sharing" | "venting" | "other" | "";
    purpose:
      | "connection"
      | "care"
      | "sharing"
      | "collaboration"
      | "venting"
      | "reassurance"
      | "";
    relationshipCategory:
      | "friend"
      | "colleague"
      | "family"
      | "romantic_interest"
      | "partner"
      | "other"
      | "";
    responseDependence: number | null;
    checkedRepeatedly: boolean;
    sentFollowUpFromAnxiety: boolean;
    notes: string;
  };
  expression: {
    feeling: string;
    need: string;
    oldPattern: string;
    matureExpression: string;
  };
  regulation: {
    contactUrgeBefore: number | null;
    contactUrgeAfter: number | null;
    delayedMinutes: number;
    delaySucceeded: boolean;
    idealizationOccurred: boolean;
    reassuranceSeekingOccurred: boolean;
    boundaryKept: boolean | null;
  };
  selfRatings: {
    emotionalStability: number | null;
    behavioralStability: number | null;
    relationshipStability: number | null;
  };
  summary: string;
  localMetrics?: LocalMetrics;
  aiAnalysis?: AIAnalysis;
  aiAnalysisStale?: boolean;
};

export type LocalMetrics = {
  exposureScore: number | null;
  selfDirectionScore: number | null;
  urgeRegulationScore: number | null;
  relationshipBalanceScore: number | null;
  dependencyActivationIndex: number | null;
};

export type AppSettings = {
  id: "default";
  schemaVersion: number;
  onboardingCompleted: boolean;
  trainingStartDate: string;
  progressionMode: ProgressionMode;
  manualTrainingDay: number | null;
  dailyTargetTime: string;
  aiEnabled: boolean;
  autoAnalyzeAfterSave: boolean;
  aiDataWindow: AIWindow;
  allowTodayFreeText: boolean;
  allowRecentFreeText: boolean;
  previewBeforeAI: boolean;
  exportIncludeAI: boolean;
  exportIncludeDrafts: boolean;
  weeklyReportModel: "deepseek-v4-flash" | "deepseek-v4-pro";
  animationMode: AnimationMode;
  fontSizeMode: FontSizeMode;
  highContrast: boolean;
  dateFormat: DateFormatMode;
  updatedAt: string;
};

export type Draft = {
  id: string;
  date: string;
  value: DailyRecord;
  updatedAt: string;
};

export type StoredAIReport = {
  id: string;
  type: "daily" | "period";
  recordId?: string;
  title: string;
  createdAt: string;
  model: "deepseek-v4-flash" | "deepseek-v4-pro";
  sourceHash: string;
  dataWindow: {
    startDate: string;
    endDate: string;
    recordCount: number;
  };
  content: AIAnalysis | PeriodReport;
  includesFreeText: boolean;
};

export type PeriodReport = {
  version: string;
  createdAt: string;
  model: "deepseek-v4-flash" | "deepseek-v4-pro";
  confidence: "low" | "medium" | "high";
  sampleSize: number;
  dateRange: { startDate: string; endDate: string };
  completion: string;
  missingDays: number;
  strongestChange: string;
  stableProgress: string[];
  recurringTriggers: string[];
  commonBehaviorLoop: string;
  healthyConnectionSignals: string[];
  dependencyActivationSignals: string[];
  nextFocus: string;
  actions: Array<{
    title: string;
    durationMinutes: number;
    instruction: string;
    successCriterion: string;
  }>;
  dataLimitations: string[];
  sourceHash: string;
};

export type CoachMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  createdAt: string;
  reportId?: string;
};

export type AppMeta = {
  key: string;
  value: unknown;
  updatedAt: string;
};

export type ImportConflictMode = "skip" | "overwrite" | "newer";
