import type { ProviderName } from '../types.js';

/**
 * Auto-detect the LLM provider from an API response body.
 * Inspects the response shape to determine which provider sent it.
 */
export function detectProvider(body: Record<string, unknown>): ProviderName | null {
  // Gemini: has 'usageMetadata' instead of 'usage'
  if ('usageMetadata' in body) {
    return 'gemini';
  }

  const usage = body.usage as Record<string, unknown> | undefined;
  if (!usage) return null;

  // Anthropic: uses 'input_tokens' (not 'prompt_tokens')
  if ('input_tokens' in usage) {
    return 'anthropic';
  }

  // OpenAI-compatible format (prompt_tokens): disambiguate by model name
  if ('prompt_tokens' in usage) {
    const model = typeof body.model === 'string' ? body.model.toLowerCase() : '';

    if (model.includes('deepseek')) return 'deepseek';
    if (model.includes('mistral') || model.includes('mixtral')) return 'mistral';
    if (model.includes('llama') || model.includes('gemma') || model.includes('mixtral')) {
      // Groq hosts open models — check for x_groq header or known model names
      if ('x_groq' in body || model.includes('groq')) return 'groq';
      // Default to groq for open-weight models when ambiguous
      return 'groq';
    }

    // Default to OpenAI for prompt_tokens format
    return 'openai';
  }

  return null;
}
