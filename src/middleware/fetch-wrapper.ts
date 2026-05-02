import type { ProviderName } from '../types.js';
import type { CostTracker } from '../tracker.js';

/**
 * Create a tracked fetch wrapper that automatically tracks LLM API costs.
 *
 * @example
 * ```typescript
 * const trackedFetch = createTrackedFetch(tracker, {
 *   domains: ['api.openai.com', 'api.anthropic.com']
 * });
 * const response = await trackedFetch('https://api.openai.com/v1/chat/completions', { ... });
 * ```
 */
export function createTrackedFetch(
  tracker: CostTracker,
  options?: {
    /** Only intercept requests to these domains. */
    domains?: string[];
    /** Default provider if auto-detection fails. */
    defaultProvider?: ProviderName;
  }
): typeof globalThis.fetch {
  const domains = options?.domains ?? [
    'api.openai.com',
    'api.anthropic.com',
    'generativelanguage.googleapis.com',
    'api.mistral.ai',
    'api.groq.com',
    'api.deepseek.com',
  ];

  const domainProviderMap: Record<string, ProviderName> = {
    'api.openai.com': 'openai',
    'api.anthropic.com': 'anthropic',
    'generativelanguage.googleapis.com': 'gemini',
    'api.mistral.ai': 'mistral',
    'api.groq.com': 'groq',
    'api.deepseek.com': 'deepseek',
  };

  return async function trackedFetch(
    input: RequestInfo | URL,
    init?: RequestInit
  ): Promise<Response> {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const hostname = getHostname(url);

    // Check if this is a tracked domain
    const isTracked = hostname && domains.some((d) => hostname.includes(d));
    if (!isTracked) {
      return globalThis.fetch(input, init);
    }

    const start = Date.now();
    const response = await globalThis.fetch(input, init);
    const latencyMs = Date.now() - start;

    // Clone response so we can read the body without consuming it
    const clone = response.clone();

    // Parse response body in the background
    try {
      const body = await clone.json() as Record<string, unknown>;
      const provider = (hostname && domainProviderMap[hostname])
        ?? options?.defaultProvider
        ?? 'openai';

      tracker.trackResponse(provider, body, { url }, latencyMs);
    } catch {
      // Response wasn't JSON or couldn't be parsed — skip tracking
    }

    return response;
  };
}

function getHostname(url: string): string | null {
  try {
    return new URL(url).hostname;
  } catch {
    return null;
  }
}
