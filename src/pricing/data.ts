import type { ModelPricing } from '../types.js';

/**
 * Built-in pricing database.
 * All costs in USD per 1 million tokens.
 * Last updated: April 2026.
 */
export const DEFAULT_PRICING: ModelPricing[] = [
  // ─── OpenAI ──────────────────────────────────────────────
  { provider: 'openai', model: 'gpt-4o',           inputPer1M: 2.50,  outputPer1M: 10.00 },
  { provider: 'openai', model: 'gpt-4o-mini',      inputPer1M: 0.15,  outputPer1M: 0.60 },
  { provider: 'openai', model: 'gpt-4-turbo',      inputPer1M: 10.00, outputPer1M: 30.00 },
  { provider: 'openai', model: 'gpt-4',            inputPer1M: 30.00, outputPer1M: 60.00 },
  { provider: 'openai', model: 'gpt-3.5-turbo',    inputPer1M: 0.50,  outputPer1M: 1.50 },
  { provider: 'openai', model: 'o3',               inputPer1M: 2.00,  outputPer1M: 8.00 },
  { provider: 'openai', model: 'o3-mini',           inputPer1M: 1.10,  outputPer1M: 4.40 },
  { provider: 'openai', model: 'o1',               inputPer1M: 15.00, outputPer1M: 60.00 },
  { provider: 'openai', model: 'o1-mini',           inputPer1M: 3.00,  outputPer1M: 12.00 },

  // ─── Anthropic ───────────────────────────────────────────
  { provider: 'anthropic', model: 'claude-opus-4',    inputPer1M: 5.00,  outputPer1M: 25.00 },
  { provider: 'anthropic', model: 'claude-sonnet-4',  inputPer1M: 3.00,  outputPer1M: 15.00 },
  { provider: 'anthropic', model: 'claude-haiku-4',   inputPer1M: 1.00,  outputPer1M: 5.00 },
  { provider: 'anthropic', model: 'claude-3-5-sonnet',inputPer1M: 3.00,  outputPer1M: 15.00 },
  { provider: 'anthropic', model: 'claude-3-5-haiku', inputPer1M: 0.80,  outputPer1M: 4.00 },
  { provider: 'anthropic', model: 'claude-3-opus',    inputPer1M: 15.00, outputPer1M: 75.00 },
  { provider: 'anthropic', model: 'claude-3-sonnet',  inputPer1M: 3.00,  outputPer1M: 15.00 },
  { provider: 'anthropic', model: 'claude-3-haiku',   inputPer1M: 0.25,  outputPer1M: 1.25 },

  // ─── Google Gemini ───────────────────────────────────────
  { provider: 'gemini', model: 'gemini-2.5-pro',        inputPer1M: 1.25,  outputPer1M: 10.00 },
  { provider: 'gemini', model: 'gemini-2.5-flash',      inputPer1M: 0.30,  outputPer1M: 2.50 },
  { provider: 'gemini', model: 'gemini-2.5-flash-lite', inputPer1M: 0.10,  outputPer1M: 0.40 },
  { provider: 'gemini', model: 'gemini-2.0-flash',      inputPer1M: 0.10,  outputPer1M: 0.40 },
  { provider: 'gemini', model: 'gemini-1.5-pro',        inputPer1M: 1.25,  outputPer1M: 5.00 },
  { provider: 'gemini', model: 'gemini-1.5-flash',      inputPer1M: 0.075, outputPer1M: 0.30 },

  // ─── Mistral ─────────────────────────────────────────────
  { provider: 'mistral', model: 'mistral-large',   inputPer1M: 0.50,  outputPer1M: 1.50 },
  { provider: 'mistral', model: 'mistral-medium',  inputPer1M: 0.40,  outputPer1M: 2.00 },
  { provider: 'mistral', model: 'mistral-small',   inputPer1M: 0.15,  outputPer1M: 0.60 },

  // ─── Groq ────────────────────────────────────────────────
  { provider: 'groq', model: 'llama-3.1-8b',       inputPer1M: 0.05,  outputPer1M: 0.08 },
  { provider: 'groq', model: 'llama-3.1-70b',      inputPer1M: 0.59,  outputPer1M: 0.79 },
  { provider: 'groq', model: 'llama-3.1-405b',     inputPer1M: 0.80,  outputPer1M: 0.80 },
  { provider: 'groq', model: 'mixtral-8x7b',       inputPer1M: 0.24,  outputPer1M: 0.24 },
  { provider: 'groq', model: 'gemma-7b',           inputPer1M: 0.07,  outputPer1M: 0.07 },

  // ─── DeepSeek ────────────────────────────────────────────
  { provider: 'deepseek', model: 'deepseek-v4-flash', inputPer1M: 0.14,  outputPer1M: 0.28 },
  { provider: 'deepseek', model: 'deepseek-v4-pro',   inputPer1M: 0.44,  outputPer1M: 0.87 },
  { provider: 'deepseek', model: 'deepseek-chat',     inputPer1M: 0.14,  outputPer1M: 0.28 },
  { provider: 'deepseek', model: 'deepseek-coder',    inputPer1M: 0.14,  outputPer1M: 0.28 },
];
