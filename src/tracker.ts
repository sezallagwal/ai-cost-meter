import type {
  CostTrackerConfig,
  UsageRecord,
  CostSummary,
  ProviderSummary,
  ModelSummary,
  QueryFilter,
  RawUsage,
  ModelPricing,
  ProviderName,
  StorageAdapter,
} from './types.js';
import { PricingRegistry } from './pricing/index.js';
import { getParser, detectProvider } from './providers/index.js';
import { createStore } from './storage/index.js';
import { generateId } from './utils/id.js';
import { csvEscape } from './utils/format.js';

/**
 * CostTracker — the main class for tracking LLM API costs and token usage.
 *
 * @example
 * ```typescript
 * const tracker = new CostTracker();
 *
 * // Track manually
 * tracker.track('openai', 'gpt-4o', { inputTokens: 100, outputTokens: 50 });
 *
 * // Or wrap an API call
 * const result = await tracker.wrap('openai', () =>
 *   openai.chat.completions.create({ model: 'gpt-4o', messages })
 * );
 *
 * // Get summary
 * const summary = await tracker.summary();
 * console.log(summary.totalCost); // $0.001250
 * ```
 */
export class CostTracker {
  private readonly store: StorageAdapter;
  private readonly pricing: PricingRegistry;
  private readonly onUsage?: (record: UsageRecord) => void;
  private readonly defaultProvider?: ProviderName;
  private lastTrackedRecord: UsageRecord | null = null;

  constructor(config?: CostTrackerConfig) {
    this.store = createStore(config);
    this.pricing = new PricingRegistry(config?.customPricing);
    this.onUsage = config?.onUsage;
    this.defaultProvider = config?.defaultProvider;
  }

  // ─── Primary Tracking Methods ────────────────────────────────────────────

  /**
   * Track a request with known token counts.
   * Use this when you already have the token usage data.
   */
  track(
    provider: ProviderName,
    model: string,
    usage: RawUsage,
    metadata?: Record<string, unknown>,
    latencyMs: number = 0
  ): UsageRecord {
    const costs = this.pricing.calculateCost(
      provider,
      model,
      usage.inputTokens,
      usage.outputTokens,
      usage.cachedTokens,
      usage.reasoningTokens
    );

    const record: UsageRecord = {
      id: generateId(),
      timestamp: new Date().toISOString(),
      provider,
      model,
      inputTokens: usage.inputTokens,
      outputTokens: usage.outputTokens,
      cachedTokens: usage.cachedTokens ?? 0,
      reasoningTokens: usage.reasoningTokens ?? 0,
      totalTokens: usage.totalTokens ?? usage.inputTokens + usage.outputTokens,
      inputCost: costs.inputCost,
      outputCost: costs.outputCost,
      totalCost: costs.totalCost,
      latencyMs,
      metadata,
    };

    // Fire-and-forget save
    void this.store.save(record);
    this.lastTrackedRecord = record;

    if (this.onUsage) {
      this.onUsage(record);
    }

    return record;
  }

  /**
   * Track a request by parsing a raw API response object.
   * Auto-detects or uses the specified provider.
   */
  trackResponse(
    providerOrResponse: ProviderName | Record<string, unknown>,
    responseOrMetadata?: Record<string, unknown>,
    metadata?: Record<string, unknown>,
    latencyMs: number = 0
  ): UsageRecord | null {
    let provider: ProviderName;
    let body: Record<string, unknown>;

    if (typeof providerOrResponse === 'string') {
      provider = providerOrResponse;
      body = responseOrMetadata ?? {};
    } else {
      body = providerOrResponse;
      provider = detectProvider(body) ?? this.defaultProvider ?? 'openai';
    }

    const parser = getParser(provider);
    const usage = parser.parseUsage(body);
    if (!usage) return null;

    const model = parser.parseModel(body) ?? 'unknown';

    return this.track(provider, model, usage, metadata, latencyMs);
  }

  /**
   * Wrap an async function and automatically track its result.
   * The function should return an object with a usage/usageMetadata field
   * (like raw API responses from OpenAI, Anthropic, etc).
   */
  async wrap<T extends Record<string, unknown>>(
    provider: ProviderName,
    fn: () => Promise<T>,
    metadata?: Record<string, unknown>
  ): Promise<T> {
    const start = Date.now();
    const result = await fn();
    const latencyMs = Date.now() - start;

    this.trackResponse(provider, result, metadata, latencyMs);

    return result;
  }

  // ─── Query Methods ───────────────────────────────────────────────────────

  /**
   * Get an aggregated cost summary, optionally filtered.
   */
  async summary(filter?: QueryFilter): Promise<CostSummary> {
    const records = await this.store.getAll(filter);
    return this.buildSummary(records);
  }

  /**
   * Get raw usage records, optionally filtered.
   */
  async records(filter?: QueryFilter): Promise<UsageRecord[]> {
    return this.store.getAll(filter);
  }

  /**
   * Get the last tracked record.
   */
  lastRecord(): UsageRecord | null {
    return this.lastTrackedRecord;
  }

  // ─── Export Methods ──────────────────────────────────────────────────────

  /**
   * Export records as JSON string.
   */
  async export(format: 'json' | 'csv', filter?: QueryFilter): Promise<string> {
    const records = await this.store.getAll(filter);

    if (format === 'json') {
      return JSON.stringify(records, null, 2);
    }

    return this.toCSV(records);
  }

  // ─── Management ──────────────────────────────────────────────────────────

  /**
   * Clear all tracked records.
   */
  async reset(): Promise<void> {
    await this.store.clear();
    this.lastTrackedRecord = null;
  }

  /**
   * Add custom pricing entries at runtime.
   */
  addPricing(pricing: ModelPricing[]): void {
    this.pricing.addPricing(pricing);
  }

  /**
   * Look up pricing for a provider/model.
   */
  getPrice(provider: ProviderName, model: string): ModelPricing | null {
    return this.pricing.getPrice(provider, model);
  }

  // ─── Private Helpers ─────────────────────────────────────────────────────

  private buildSummary(records: UsageRecord[]): CostSummary {
    const byProvider: Record<string, ProviderSummary> = {};
    const byModel: Record<string, ModelSummary> = {};
    let totalCost = 0;
    let totalTokens = 0;
    let totalInputTokens = 0;
    let totalOutputTokens = 0;
    let totalLatency = 0;

    for (const r of records) {
      totalCost += r.totalCost;
      totalTokens += r.totalTokens;
      totalInputTokens += r.inputTokens;
      totalOutputTokens += r.outputTokens;
      totalLatency += r.latencyMs;

      // Aggregate by provider
      if (!byProvider[r.provider]) {
        byProvider[r.provider] = {
          provider: r.provider,
          totalCost: 0,
          totalTokens: 0,
          requestCount: 0,
        };
      }
      byProvider[r.provider].totalCost += r.totalCost;
      byProvider[r.provider].totalTokens += r.totalTokens;
      byProvider[r.provider].requestCount += 1;

      // Aggregate by model
      const modelKey = `${r.provider}/${r.model}`;
      if (!byModel[modelKey]) {
        byModel[modelKey] = {
          provider: r.provider,
          model: r.model,
          totalCost: 0,
          totalTokens: 0,
          totalInputTokens: 0,
          totalOutputTokens: 0,
          requestCount: 0,
          avgCostPerRequest: 0,
        };
      }
      byModel[modelKey].totalCost += r.totalCost;
      byModel[modelKey].totalTokens += r.totalTokens;
      byModel[modelKey].totalInputTokens += r.inputTokens;
      byModel[modelKey].totalOutputTokens += r.outputTokens;
      byModel[modelKey].requestCount += 1;
    }

    // Calculate averages
    const requestCount = records.length;
    for (const m of Object.values(byModel)) {
      m.avgCostPerRequest = m.requestCount > 0 ? m.totalCost / m.requestCount : 0;
    }

    return {
      totalCost: this.round(totalCost),
      totalTokens,
      totalInputTokens,
      totalOutputTokens,
      requestCount,
      avgCostPerRequest: requestCount > 0 ? this.round(totalCost / requestCount) : 0,
      avgLatencyMs: requestCount > 0 ? Math.round(totalLatency / requestCount) : 0,
      byProvider,
      byModel,
    };
  }

  private toCSV(records: UsageRecord[]): string {
    const headers = [
      'id', 'timestamp', 'provider', 'model',
      'inputTokens', 'outputTokens', 'cachedTokens', 'reasoningTokens',
      'totalTokens', 'inputCost', 'outputCost', 'totalCost', 'latencyMs',
    ];

    const rows = records.map((r) =>
      [
        r.id, r.timestamp, r.provider, r.model,
        r.inputTokens, r.outputTokens, r.cachedTokens, r.reasoningTokens,
        r.totalTokens, r.inputCost, r.outputCost, r.totalCost, r.latencyMs,
      ].map(csvEscape).join(',')
    );

    return [headers.join(','), ...rows].join('\n');
  }

  private round(n: number): number {
    return Math.round(n * 1e8) / 1e8;
  }
}
