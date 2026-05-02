import type { ProviderParser, RawUsage } from '../types.js';

/** Parser for DeepSeek API responses. */
export const deepseekParser: ProviderParser = {
  name: 'deepseek',

  parseUsage(body: Record<string, unknown>): RawUsage | null {
    const usage = body.usage as Record<string, unknown> | undefined;
    if (!usage) return null;

    const inputTokens = asNumber(usage.prompt_tokens);
    const outputTokens = asNumber(usage.completion_tokens);

    // DeepSeek-specific cache fields
    const cacheHit = asNumber(usage.prompt_cache_hit_tokens);
    const cacheMiss = asNumber(usage.prompt_cache_miss_tokens);
    const cachedTokens = cacheHit + cacheMiss;

    // DeepSeek reasoning/thinking tokens
    let reasoningTokens = 0;
    const details = usage.completion_tokens_details as Record<string, unknown> | undefined;
    if (details) {
      reasoningTokens = asNumber(details.reasoning_tokens);
    }

    return {
      inputTokens,
      outputTokens,
      cachedTokens: cachedTokens || undefined,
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
