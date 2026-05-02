import type { ProviderParser, RawUsage } from '../types.js';

/** Parser for Google Gemini API responses. */
export const geminiParser: ProviderParser = {
  name: 'gemini',

  parseUsage(body: Record<string, unknown>): RawUsage | null {
    const meta = body.usageMetadata as Record<string, unknown> | undefined;
    if (!meta) return null;

    const inputTokens = asNumber(meta.promptTokenCount);
    const outputTokens = asNumber(meta.candidatesTokenCount);
    const cachedTokens = asNumber(meta.cachedContentTokenCount);
    const reasoningTokens = asNumber(meta.thoughtsTokenCount);

    return {
      inputTokens,
      outputTokens,
      cachedTokens: cachedTokens || undefined,
      reasoningTokens: reasoningTokens || undefined,
      totalTokens: asNumber(meta.totalTokenCount) || inputTokens + outputTokens,
    };
  },

  parseModel(body: Record<string, unknown>): string | null {
    // Gemini responses may have modelVersion field
    if (typeof body.modelVersion === 'string') return body.modelVersion;
    if (typeof body.model === 'string') return body.model;
    return null;
  },
};

function asNumber(val: unknown): number {
  return typeof val === 'number' ? val : 0;
}
