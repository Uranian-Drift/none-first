export type CoreKey = "solitude" | "action" | "emotion" | "expression" | "relationship";
export type RewardType = "core_energy" | "memory_fragment" | "boundary_badge" | "navigation_permission";
export type RewardSourceType = "daily_record" | "boss" | "achievement" | "random_event" | "chapter" | "tool" | "migration";

export type GameProfile = {
  id: "default";
  codename: string;
  gamificationEnabled: boolean;
  storyEnabled: boolean;
  randomEventsEnabled: boolean;
  achievementPopupEnabled: boolean;
  archetypesEnabled: boolean;
  calibrationEnabled: boolean;
  characterPreference: "male" | "female" | "mixed";
  motionMode: "full" | "reduced";
  soundEnabled: boolean;
  createdAt: string;
  updatedAt: string;
};

export type GameProgress = {
  id: "default";
  level: number;
  levelTitle: string;
  currentChapter: number;
  totalCoreEnergy: number;
  memoryFragments: number;
  boundaryBadges: number;
  navigationPermissions: number;
  solitudeCore: number | null;
  actionCore: number | null;
  emotionCore: number | null;
  expressionCore: number | null;
  relationshipCore: number | null;
  relationshipReadiness: number | null;
  sampleSize: number;
  updatedAt: string;
};

export type RewardEvent = {
  id: string;
  sourceKey: string;
  sourceType: RewardSourceType;
  sourceId: string;
  rewardType: RewardType;
  amount: number;
  createdAt: string;
};

export type AchievementDefinition = {
  id: string;
  title: string;
  description: string;
  core: CoreKey;
  hidden: boolean;
};

export type UserAchievement = {
  id: string;
  achievementId: string;
  triggerRecordId?: string;
  unlockedAt: string;
  popupSeenAt?: string;
};

export type RandomEventChoice = {
  id: string;
  label: string;
  shortTermEffect: string;
  reinforcedPattern: string;
  steadierAlternative: string;
};

export type RandomTrainingEvent = {
  id: string;
  title: string;
  scenario: string;
  choices: RandomEventChoice[];
  linkedCore: CoreKey;
  reward: { type: RewardType; amount: number };
  minimumDay: number;
  maximumDay: number;
  cooldownDays: number;
};

export type RandomEventHistory = {
  id: string;
  eventId: string;
  date: string;
  trainingDay: number;
  choiceId: string;
  completedAt: string;
};

export type BossAttempt = {
  id: string;
  bossId: string;
  chapterNumber: number;
  status: "started" | "completed" | "retry";
  reflection: string;
  startedAt: string;
  completedAt?: string;
};

export type ToolUsage = {
  id: string;
  toolId: string;
  date: string;
  createdAt: string;
};

export type StoryProgress = {
  id: string;
  chapterNumber: number;
  status: "locked" | "unlocked" | "completed";
  unlockedAt?: string;
  completedAt?: string;
  updatedAt: string;
};

export type ArchetypeProgress = {
  id: string;
  archetypeId: string;
  unlockLevel: number;
  selected: boolean;
  updatedAt: string;
};

export type ReciprocitySignal = {
  description: string;
  date?: string;
  evidenceType: "initiative" | "time_investment" | "care" | "consistency" | "boundary_respect" | "clarity";
};

export type MismatchSignal = {
  description: string;
  date?: string;
  signalType: "avoidance" | "inconsistency" | "boundary_violation" | "one_sided" | "unclear_intent" | "value_conflict";
};

export type RelationshipCalibration = {
  id: string;
  alias: string;
  relationshipStage: "unknown" | "acquaintance" | "friend" | "dating" | "ambiguous" | "partner" | "separated";
  createdAt: string;
  updatedAt: string;
  confirmedFacts: string[];
  projections: string[];
  admiredTraits: string[];
  concerns: string[];
  reciprocitySignals: ReciprocitySignal[];
  mismatchSignals: MismatchSignal[];
  controllableActions: string[];
  uncontrollableOutcomes: string[];
  nextAction: string;
  stopConditions: string[];
  reviewDate?: string;
};

export type GamificationContext = {
  currentChapter: number;
  currentTrainingDay: number;
  cores: Record<CoreKey, number | null>;
  currentBoss: string | null;
  recentAchievements: string[];
  calibrationActive: boolean;
};
