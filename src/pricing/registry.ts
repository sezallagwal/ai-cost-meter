import type { ModelPricing, ProviderName } from '../types.js';
import { DEFAULT_PRICING } from './data.js';

/**
 * PricingRegistry handles model price lookups with fuzzy matching
 * and user-defined overrides.
 */
export class PricingRegistry {
  private readonly entries: ModelPricing[];

  constructor(customPricing?: ModelPricing[]) {
    // Custom pricing takes precedence (inserted first so lookup finds them first)
    this.entries = [...(customPricing ?? []), ...DEFAULT_PRICING];
  }

  /**
   * Look up pricing for a given provider and model.
   * Uses fuzzy matching: strips date suffixes, normalizes separators.
   */
  getPrice(provider: ProviderName, model: string): ModelPricing | null {
    const normalized = this.normalizeModel(model);

    // 1. Exact match on normalized name
    let match = this.entries.find(
      (e) => e.provider === provider && this.normalizeModel(e.model) === normalized
    );
    if (match) return match;

    // 2. Prefix match (e.g., 'gpt-4o-2024-11-20' matches 'gpt-4o')
    match = this.entries.find(
      (e) => e.provider === provider && normalized.startsWith(this.normalizeModel(e.model))
    );
    if (match) return match;

    // 3. Contains match (e.g., 'claude-3-5-sonnet-20241022' contains 'claude-3-5-sonnet')
    match = this.entries.find(
      (e) => e.provider === provider && normalized.includes(this.normalizeModel(e.model))
    );
    if (match) return match;

    return null;
  }

  /**
   * Calculate cost from token counts and pricing.
   */
  calculateCost(
    provider: ProviderName,
    model: string,
    inputTokens: number,
    outputTokens: number,
    _cachedTokens?: number,
    _reasoningTokens?: number
  ): { inputCost: number; outputCost: number; totalCost: number } {
    const pricing = this.getPrice(provider, model);

    if (!pricing) {
      console.warn(
        `[llm-cost-tracker] Unknown model "${model}" for provider "${provider}". Cost will be $0.00. ` +
        `Use customPricing to add pricing for this model.`
      );
      return { inputCost: 0, outputCost: 0, totalCost: 0 };
    }

    const inputCost = (inputTokens / 1_000_000) * pricing.inputPer1M;
    const outputCost = (outputTokens / 1_000_000) * pricing.outputPer1M;
    const totalCost = inputCost + outputCost;

    return {
      inputCost: this.round(inputCost),
      outputCost: this.round(outputCost),
      totalCost: this.round(totalCost),
    };
  }

  /** Add pricing entries at runtime. New entries take precedence. */
  addPricing(pricing: ModelPricing[]): void {
    this.entries.unshift(...pricing);
  }

  /** Get all registered pricing entries. */
  getAllPricing(): readonly ModelPricing[] {
    return this.entries;
  }

  /**
   * Normalize model name for fuzzy matching.
   * Strips date suffixes, converts to lowercase, removes extra separators.
   */
  private normalizeModel(model: string): string {
    return model
      .toLowerCase()
      .trim()
      // Remove date suffixes like -20241022, -2024-11-20
      .replace(/-\d{4}[-]?\d{2}[-]?\d{2}$/, '')
      // Remove version suffixes like -v2, -v3
      .replace(/-v\d+$/, '')
      // Remove trailing -latest
      .replace(/-latest$/, '');
  }

  /** Round to 8 decimal places to avoid floating-point drift. */
  private round(n: number): number {
    return Math.round(n * 1e8) / 1e8;
  }
}
