export type AIErrorCode =
  | "BAD_REQUEST"
  | "UNAUTHORIZED"
  | "INSUFFICIENT_BALANCE"
  | "UNPROCESSABLE"
  | "RATE_LIMITED"
  | "UPSTREAM_ERROR"
  | "UPSTREAM_BUSY"
  | "TIMEOUT"
  | "AI_EMPTY_CONTENT"
  | "AI_NON_JSON"
  | "AI_SCHEMA_INVALID"
  | "NETWORK"
  | "NOT_CONFIGURED"
  | "FORBIDDEN"
  | "UNKNOWN";

export class AIRequestError extends Error {
  code: AIErrorCode;
  status: number;

  constructor(code: AIErrorCode, message: string, status = 500) {
    super(message);
    this.name = "AIRequestError";
    this.code = code;
    this.status = status;
  }
}

export function mapStatusToAIError(status: number): AIRequestError {
  if (status === 400) return new AIRequestError("BAD_REQUEST", "请求格式错误，请刷新后重试。", 400);
  if (status === 401) return new AIRequestError("UNAUTHORIZED", "DeepSeek API Key无效。", 401);
  if (status === 402) return new AIRequestError("INSUFFICIENT_BALANCE", "DeepSeek账户余额不足。", 402);
  if (status === 422) return new AIRequestError("UNPROCESSABLE", "DeepSeek参数不合法。", 422);
  if (status === 429) return new AIRequestError("RATE_LIMITED", "请求频率过高，请稍后重试。", 429);
  if (status === 503) return new AIRequestError("UPSTREAM_BUSY", "DeepSeek服务繁忙，请稍后重试。", 503);
  if (status >= 500) return new AIRequestError("UPSTREAM_ERROR", "DeepSeek服务异常，请稍后重试。", status);
  return new AIRequestError("UNKNOWN", "AI请求失败。", status);
}

export function toPublicAIError(error: unknown): { error: string; code: AIErrorCode; status: number } {
  if (error instanceof AIRequestError) {
    return { error: error.message, code: error.code, status: error.status };
  }
  if (error instanceof Error && error.message === "AI_EMPTY_CONTENT") {
    return { error: "AI返回空内容，请重试。", code: "AI_EMPTY_CONTENT", status: 502 };
  }
  if (error instanceof Error && error.message === "AI_NON_JSON") {
    return { error: "AI返回内容不是合法JSON，请重试。", code: "AI_NON_JSON", status: 502 };
  }
  return { error: "AI分析暂不可用。", code: "UNKNOWN", status: 500 };
}
