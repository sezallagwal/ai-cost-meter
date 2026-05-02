/**
 * llm-cost-tracker
 *
 * Lightweight, zero-dependency LLM API cost & token usage tracker
 * for OpenAI, Anthropic, Gemini, Mistral, Groq, and DeepSeek.
 *
 * @packageDocumentation
 */

// Core
export { CostTracker } from './tracker.js';

// Types
export type {
  CostTrackerConfig,
  UsageRecord,
  CostSummary,
  ProviderSummary,
  ModelSummary,
  ModelPricing,
  ProviderName,
  RawUsage,
  StorageAdapter,
  QueryFilter,
  ProviderParser,
} from './types.js';

// Pricing
export { PricingRegistry, DEFAULT_PRICING } from './pricing/index.js';

// Providers
export { detectProvider, getParser, getProviderNames } from './providers/index.js';

// Storage
export { MemoryStore, JsonFileStore, createStore } from './storage/index.js';

// Utils
export { formatUSD, formatNumber } from './utils/format.js';
export { startOfToday, startOfWeek, startOfMonth } from './utils/time.js';

// Version
export const VERSION = '1.0.0';
