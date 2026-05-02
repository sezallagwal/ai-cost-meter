import type { ProviderParser, RawUsage } from '../types.js';

/** Parser for Mistral API responses (OpenAI-compatible format). */
export const mistralParser: ProviderParser = {
  name: 'mistral',

  parseUsage(body: Record<string, unknown>): RawUsage | null {
    const usage = body.usage as Record<string, unknown> | undefined;
    if (!usage) return null;

    const inputTokens = asNumber(usage.prompt_tokens);
    const outputTokens = asNumber(usage.completion_tokens);

    return {
      inputTokens,
      outputTokens,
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
