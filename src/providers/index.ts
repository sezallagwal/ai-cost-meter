import type { ProviderName, ProviderParser } from '../types.js';
import { openaiParser } from './openai.js';
import { anthropicParser } from './anthropic.js';
import { geminiParser } from './gemini.js';
import { mistralParser } from './mistral.js';
import { groqParser } from './groq.js';
import { deepseekParser } from './deepseek.js';

export { detectProvider } from './detector.js';

/** Registry of all built-in provider parsers. */
const parsers: Record<string, ProviderParser> = {
  openai: openaiParser,
  anthropic: anthropicParser,
  gemini: geminiParser,
  mistral: mistralParser,
  groq: groqParser,
  deepseek: deepseekParser,
};

/**
 * Get the parser for a specific provider.
 * Falls back to OpenAI parser for unknown providers (most use compatible format).
 */
export function getParser(provider: ProviderName): ProviderParser {
  return parsers[provider] ?? openaiParser;
}

/** Get all registered provider names. */
export function getProviderNames(): string[] {
  return Object.keys(parsers);
}
