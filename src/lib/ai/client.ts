import { AIRequestError, mapStatusToAIError } from "@/lib/ai/errors";
import type { SupportedModel } from "@/lib/ai/schemas";

type ChatOptions = {
  model: SupportedModel;
  systemPrompt: string;
  userContent: string;
  maxTokens: number;
  thinking: "disabled" | "enabled";
  reasoningEffort?: "high";
  timeoutMs?: number;
  apiKey?: string;
};

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function shouldRetry(status: number): boolean {
  return status === 429 || status === 500 || status === 503;
}

export function getAIConfig(apiKey = process.env.DEEPSEEK_API_KEY?.trim() ?? "") {
  return {
    apiKey,
    baseUrl: process.env.DEEPSEEK_BASE_URL ?? "https://api.deepseek.com",
    defaultModel: process.env.DEEPSEEK_DEFAULT_MODEL ?? "deepseek-chat",
    proModel: process.env.DEEPSEEK_PRO_MODEL ?? "deepseek-reasoner"
  };
}

export async function callDeepSeek(options: ChatOptions): Promise<{
  content: string;
  usage?: { promptTokens?: number; completionTokens?: number; totalTokens?: number };
}> {
  const config = getAIConfig(options.apiKey);
  if (!config.apiKey) {
    throw new AIRequestError("NOT_CONFIGURED", "尚未配置DeepSeek API Key。", 503);
  }

  const url = `${config.baseUrl.replace(/\/$/, "")}/chat/completions`;
  let lastError: unknown;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? 45_000);
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${config.apiKey}`
        },
        body: JSON.stringify({
          model: options.model === "deepseek-v4-pro" ? config.proModel : config.defaultModel,
          messages: [
            { role: "system", content: options.systemPrompt },
            { role: "user", content: options.userContent }
          ],
          response_format: { type: "json_object" },
          max_tokens: options.maxTokens
        }),
        signal: controller.signal
      });
      clearTimeout(timeout);

      if (!response.ok) {
        const mapped = mapStatusToAIError(response.status);
        if (attempt < 2 && shouldRetry(response.status)) {
          lastError = mapped;
          await sleep(600 * 2 ** attempt);
          continue;
        }
        throw mapped;
      }

      const data = (await response.json()) as {
        choices?: Array<{ message?: { content?: string; reasoning_content?: string } }>;
        usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
      };
      const content = data.choices?.[0]?.message?.content ?? "";
      if (!content.trim()) {
        throw new Error("AI_EMPTY_CONTENT");
      }
      return {
        content,
        usage: data.usage
          ? {
              promptTokens: data.usage.prompt_tokens,
              completionTokens: data.usage.completion_tokens,
              totalTokens: data.usage.total_tokens
            }
          : undefined
      };
    } catch (error) {
      clearTimeout(timeout);
      if (error instanceof DOMException && error.name === "AbortError") {
        lastError = new AIRequestError("TIMEOUT", "AI请求超时，请稍后重试。", 504);
      } else {
        lastError = error;
      }
      if (attempt < 2 && !(lastError instanceof AIRequestError && [401, 402, 422].includes(lastError.status))) {
        await sleep(600 * 2 ** attempt);
        continue;
      }
      break;
    }
  }

  if (lastError instanceof Error) throw lastError;
  throw new AIRequestError("NETWORK", "网络连接失败，请稍后重试。", 503);
}
