/**
 * Core type definitions for llm-cost-tracker.
 * @packageDocumentation
 */

// ─── Provider Names ──────────────────────────────────────────────────────────

/** Supported LLM provider names. Extensible via string for custom providers. */
export type ProviderName =
  | 'openai'
  | 'anthropic'
  | 'gemini'
  | 'mistral'
  | 'groq'
  | 'deepseek'
  | (string & {});

// ─── Configuration ───────────────────────────────────────────────────────────

/** Configuration options for the CostTracker constructor. */
export interface CostTrackerConfig {
  /** Storage backend. Defaults to 'memory'. */
  store?: 'memory' | 'json-file' | StorageAdapter;
  /** File path for 'json-file' store. Defaults to './llm-costs.jsonl'. */
  storePath?: string;
  /** Maximum records to keep in memory store. Defaults to 10000. */
  maxRecords?: number;
  /** Custom/override pricing definitions. */
  customPricing?: ModelPricing[];
  /** Callback fired after each tracked request. */
  onUsage?: (record: UsageRecord) => void;
  /** Default provider when auto-detection is not possible. */
  defaultProvider?: ProviderName;
}

// ─── Pricing ─────────────────────────────────────────────────────────────────

/** Price definition for a specific model. All costs in USD per 1M tokens. */
export interface ModelPricing {
  /** Provider name (e.g., 'openai'). */
  provider: ProviderName;
  /** Model identifier or pattern (e.g., 'gpt-4o'). */
  model: string;
  /** Cost per 1M input tokens in USD. */
  inputPer1M: number;
  /** Cost per 1M output tokens in USD. */
  outputPer1M: number;
  /** Cost per 1M cached input tokens in USD (optional). */
  cachedInputPer1M?: number;
  /** Cost per 1M reasoning/thinking output tokens in USD (optional). */
  reasoningOutputPer1M?: number;
}

// ─── Raw Usage (extracted from provider responses) ───────────────────────────

/** Raw token counts extracted from a provider's API response. */
export interface RawUsage {
  inputTokens: number;
  outputTokens: number;
  cachedTokens?: number;
  reasoningTokens?: number;
  totalTokens?: number;
}

// ─── Usage Record (stored) ───────────────────────────────────────────────────

/** A single tracked LLM API call with cost breakdown. */
export interface UsageRecord {
  /** Unique record ID. */
  id: string;
  /** When the request was made. */
  timestamp: string;
  /** LLM provider name. */
  provider: ProviderName;
  /** Model identifier used. */
  model: string;
  /** Number of input/prompt tokens. */
  inputTokens: number;
  /** Number of output/completion tokens. */
  outputTokens: number;
  /** Number of cached input tokens (if applicable). */
  cachedTokens: number;
  /** Number of reasoning/thinking tokens (if applicable). */
  reasoningTokens: number;
  /** Total tokens (input + output). */
  totalTokens: number;
  /** Cost for input tokens in USD. */
  inputCost: number;
  /** Cost for output tokens in USD. */
  outputCost: number;
  /** Total cost in USD. */
  totalCost: number;
  /** Request latency in milliseconds. */
  latencyMs: number;
  /** Optional user-defined metadata. */
  metadata?: Record<string, unknown>;
}

// ─── Cost Summary (aggregated) ───────────────────────────────────────────────

/** Aggregated summary of tracked costs and usage. */
export interface CostSummary {
  totalCost: number;
  totalTokens: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  requestCount: number;
  avgCostPerRequest: number;
  avgLatencyMs: number;
  byProvider: Record<string, ProviderSummary>;
  byModel: Record<string, ModelSummary>;
}

/** Per-provider aggregated stats. */
export interface ProviderSummary {
  provider: string;
  totalCost: number;
  totalTokens: number;
  requestCount: number;
}

/** Per-model aggregated stats. */
export interface ModelSummary {
  provider: string;
  model: string;
  totalCost: number;
  totalTokens: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  requestCount: number;
  avgCostPerRequest: number;
}

// ─── Storage ─────────────────────────────────────────────────────────────────

/** Interface for pluggable storage backends. */
export interface StorageAdapter {
  /** Save a usage record. */
  save(record: UsageRecord): Promise<void>;
  /** Retrieve records, optionally filtered. */
  getAll(filter?: QueryFilter): Promise<UsageRecord[]>;
  /** Delete all records. */
  clear(): Promise<void>;
}

/** Filter options for querying stored records. */
export interface QueryFilter {
  /** Filter by provider. */
  provider?: ProviderName;
  /** Filter by model name (exact match). */
  model?: string;
  /** Only records after this date. */
  from?: Date;
  /** Only records before this date. */
  to?: Date;
  /** Maximum number of records to return. */
  limit?: number;
}

// ─── Provider Parser ─────────────────────────────────────────────────────────

/** Interface that each provider response parser implements. */
export interface ProviderParser {
  /** Provider name this parser handles. */
  name: ProviderName;
  /** Extract raw token usage from a provider's API response body. */
  parseUsage(responseBody: Record<string, unknown>): RawUsage | null;
  /** Extract the model name from a provider's API response body. */
  parseModel(responseBody: Record<string, unknown>): string | null;
}
