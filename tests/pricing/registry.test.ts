import { describe, it, expect } from 'vitest';
import { PricingRegistry } from '../../src/pricing/registry';

describe('PricingRegistry', () => {
  const registry = new PricingRegistry();

  describe('getPrice', () => {
    it('should find exact model match', () => {
      const price = registry.getPrice('openai', 'gpt-4o');
      expect(price).not.toBeNull();
      expect(price!.inputPer1M).toBe(2.5);
      expect(price!.outputPer1M).toBe(10.0);
    });

    it('should fuzzy match model with date suffix', () => {
      const price = registry.getPrice('openai', 'gpt-4o-2024-11-20');
      expect(price).not.toBeNull();
      expect(price!.model).toBe('gpt-4o');
    });

    it('should fuzzy match model with compact date suffix', () => {
      const price = registry.getPrice('anthropic', 'claude-3-5-sonnet-20241022');
      expect(price).not.toBeNull();
      expect(price!.model).toBe('claude-3-5-sonnet');
    });

    it('should return null for unknown model', () => {
      const price = registry.getPrice('openai', 'totally-fake-model-xyz');
      expect(price).toBeNull();
    });

    it('should find Gemini models', () => {
      const price = registry.getPrice('gemini', 'gemini-2.5-flash');
      expect(price).not.toBeNull();
      expect(price!.inputPer1M).toBe(0.30);
    });

    it('should find DeepSeek models', () => {
      const price = registry.getPrice('deepseek', 'deepseek-chat');
      expect(price).not.toBeNull();
    });
  });

  describe('calculateCost', () => {
    it('should calculate cost correctly for gpt-4o', () => {
      const cost = registry.calculateCost('openai', 'gpt-4o', 1000, 500);
      // input: (1000/1M) * 2.50 = 0.0025
      // output: (500/1M) * 10.00 = 0.005
      expect(cost.inputCost).toBeCloseTo(0.0025, 6);
      expect(cost.outputCost).toBeCloseTo(0.005, 6);
      expect(cost.totalCost).toBeCloseTo(0.0075, 6);
    });

    it('should return zero cost for unknown model', () => {
      const cost = registry.calculateCost('openai', 'unknown-model', 1000, 500);
      expect(cost.totalCost).toBe(0);
    });

    it('should handle zero tokens', () => {
      const cost = registry.calculateCost('openai', 'gpt-4o', 0, 0);
      expect(cost.totalCost).toBe(0);
    });

    it('should handle large token counts', () => {
      const cost = registry.calculateCost('openai', 'gpt-4o', 1_000_000, 1_000_000);
      expect(cost.inputCost).toBeCloseTo(2.5, 4);
      expect(cost.outputCost).toBeCloseTo(10.0, 4);
    });
  });

  describe('addPricing', () => {
    it('should allow custom pricing to override defaults', () => {
      const custom = new PricingRegistry([
        { provider: 'openai', model: 'gpt-4o', inputPer1M: 1.00, outputPer1M: 5.00 },
      ]);
      const price = custom.getPrice('openai', 'gpt-4o');
      expect(price!.inputPer1M).toBe(1.00); // Custom, not default 2.50
    });

    it('should support runtime pricing additions', () => {
      const reg = new PricingRegistry();
      reg.addPricing([
        { provider: 'custom', model: 'my-model', inputPer1M: 0.01, outputPer1M: 0.02 },
      ]);
      const price = reg.getPrice('custom', 'my-model');
      expect(price).not.toBeNull();
      expect(price!.inputPer1M).toBe(0.01);
    });
  });
});
