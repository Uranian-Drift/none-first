import type { RelationshipCalibration } from "@/types/gamification";

export type CalibrationGuidance =
  | "信息不足，继续观察"
  | "可以进行一次低压力、清晰的沟通"
  | "当前投入明显高于关系基础"
  | "关系存在一定互惠信号"
  | "对方边界已经明确，应停止继续推进"
  | "当前关系信息长期不清晰，建议设置观察期限";

export function getCalibrationGuidance(item: RelationshipCalibration): CalibrationGuidance {
  if (item.mismatchSignals.some((signal) => signal.signalType === "boundary_violation") || item.stopConditions.some((condition) => condition.trim())) {
    return "对方边界已经明确，应停止继续推进";
  }
  if (!item.confirmedFacts.length && !item.reciprocitySignals.length && !item.mismatchSignals.length) return "信息不足，继续观察";
  if (item.mismatchSignals.filter((signal) => signal.signalType === "one_sided").length > item.reciprocitySignals.length) return "当前投入明显高于关系基础";
  if (item.reciprocitySignals.length >= 2) return "关系存在一定互惠信号";
  if (item.relationshipStage === "ambiguous" && item.mismatchSignals.some((signal) => signal.signalType === "unclear_intent")) return "当前关系信息长期不清晰，建议设置观察期限";
  return "可以进行一次低压力、清晰的沟通";
}
