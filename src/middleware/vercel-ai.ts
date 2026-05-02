/**
 * Vercel AI SDK middleware for automatic cost tracking.
 *
 * @example
 * ```typescript
 * import { wrapLanguageModel } from 'ai';
 * import { CostTracker } from 'llm-cost-tracker';
 * import { costTrackerMiddleware } from 'llm-cost-tracker/middleware/vercel-ai';
 *
 * const tracker = new CostTracker();
 * const model = wrapLanguageModel({
 *   model: openai('gpt-4o'),
 *   middleware: costTrackerMiddleware(tracker),
 * });
 * ```
 *
 * @packageDocumentation
 */

import type { CostTracker } from '../tracker.js';
import type { ProviderName } from '../types.js';

/**
 * LanguageModelV1Middleware-compatible object for Vercel AI SDK.
 * Intercepts generate/stream calls to track token usage and costs.
 */
export function costTrackerMiddleware(
  tracker: CostTracker,
  options?: {
    /** Override provider detection. */
    provider?: ProviderName;
    /** Additional metadata to attach to each record. */
    metadata?: Record<string, unknown>;
  }
) {
  return {
    wrapGenerate: async (opts: {
      doGenerate: () => Promise<{
        text?: string;
        usage?: { promptTokens: number; completionTokens: number };
        [key: string]: unknown;
      }>;
      params: { model?: { modelId?: string; provider?: string }; [key: string]: unknown };
    }) => {
      const start = Date.now();
      const result = await opts.doGenerate();
      const latencyMs = Date.now() - start;

      if (result.usage) {
        const modelId = opts.params?.model?.modelId ?? 'unknown';
        const provider =
          options?.provider ??
          (opts.params?.model?.provider as ProviderName) ??
          'openai';

        tracker.track(
          provider,
          modelId,
          {
            inputTokens: result.usage.promptTokens,
            outputTokens: result.usage.completionTokens,
          },
          options?.metadata,
          latencyMs
        );
      }

      return result;
    },
  };
}
