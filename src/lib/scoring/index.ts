import type { DailyRecord, LocalMetrics } from "@/types/domain";
import { calculateDependencyActivationIndex } from "@/lib/scoring/dependencyActivation";
import { calculateExposureScore } from "@/lib/scoring/exposure";
import { calculateRelationshipBalanceScore } from "@/lib/scoring/relationshipBalance";
import { calculateSelfDirectionScore } from "@/lib/scoring/selfDirection";
import { calculateUrgeRegulationScore } from "@/lib/scoring/urgeRegulation";

export const metricExplanations = {
  exposureScore: "完成训练得70分，实际时长达到计划时最多再加30分；未完成记0分。",
  selfDirectionScore: "完成独立行动得70分，时长达到30分钟时最多再加30分；未填写显示无数据。",
  urgeRegulationScore: "仅在有联系冲动时计算：延迟10分钟占40%，主观延迟成功占30%，冲动下降比例占30%。",
  relationshipBalanceScore: "仅在发生连接行为时计算：低回应依赖占40%，目的不是寻求确认占30%，保持边界占30%。",
  dependencyActivationIndex:
    "只反映当前记录中的行为信号，不代表依恋类型、人格或临床诊断。联系冲动占40%，寻求确认占20%，理想化占15%，反复查看占15%，回应依赖占10%。"
};

export function calculateLocalMetrics(record: DailyRecord): LocalMetrics {
  return {
    exposureScore: calculateExposureScore(record.exposure),
    selfDirectionScore: calculateSelfDirectionScore(record.independentAction),
    urgeRegulationScore: calculateUrgeRegulationScore(record.regulation),
    relationshipBalanceScore: calculateRelationshipBalanceScore({
      occurred: record.connection.occurred,
      responseDependence: record.connection.responseDependence,
      purpose: record.connection.purpose,
      boundaryKept: record.regulation.boundaryKept
    }),
    dependencyActivationIndex: calculateDependencyActivationIndex({
      contactUrgeBefore: record.regulation.contactUrgeBefore,
      reassuranceSeekingOccurred: record.regulation.reassuranceSeekingOccurred,
      idealizationOccurred: record.regulation.idealizationOccurred,
      checkedRepeatedly: record.connection.checkedRepeatedly,
      responseDependence: record.connection.responseDependence
    })
  };
}
