import type { ProviderParser, RawUsage } from '../types.js';

/** Parser for OpenAI API responses. */
export const openaiParser: ProviderParser = {
  name: 'openai',

  parseUsage(body: Record<string, unknown>): RawUsage | null {
    const usage = body.usage as Record<string, unknown> | undefined;
    if (!usage) return null;

    const inputTokens = asNumber(usage.prompt_tokens);
    const outputTokens = asNumber(usage.completion_tokens);

    // Extract reasoning tokens from completion_tokens_details
    let reasoningTokens = 0;
    const details = usage.completion_tokens_details as Record<string, unknown> | undefined;
    if (details) {
      reasoningTokens = asNumber(details.reasoning_tokens);
    }

    return {
      inputTokens,
      outputTokens,
      reasoningTokens: reasoningTokens || undefined,
      totalTokens: asNumber(usage.total_tokens) || inputTokens + outputTokens,
    };
  },

  parseModel(body: Record<string, unknown>): string | null {
    return typeof body.model === 'string' ? body.model : null;
  },
};

function asNumber(val: unknown): number {
  return typeof val === 'number' ? val : 0;
}
