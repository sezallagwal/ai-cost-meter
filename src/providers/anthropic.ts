import type { ProviderParser, RawUsage } from '../types.js';

/** Parser for Anthropic Claude API responses. */
export const anthropicParser: ProviderParser = {
  name: 'anthropic',

  parseUsage(body: Record<string, unknown>): RawUsage | null {
    const usage = body.usage as Record<string, unknown> | undefined;
    if (!usage) return null;

    const inputTokens = asNumber(usage.input_tokens);
    const outputTokens = asNumber(usage.output_tokens);

    // Anthropic cache tokens
    const cacheCreation = asNumber(usage.cache_creation_input_tokens);
    const cacheRead = asNumber(usage.cache_read_input_tokens);
    const cachedTokens = cacheCreation + cacheRead;

    return {
      inputTokens,
      outputTokens,
      cachedTokens: cachedTokens || undefined,
      totalTokens: inputTokens + outputTokens,
    };
  },

  parseModel(body: Record<string, unknown>): string | null {
    return typeof body.model === 'string' ? body.model : null;
  },
};

function asNumber(val: unknown): number {
  return typeof val === 'number' ? val : 0;
}
