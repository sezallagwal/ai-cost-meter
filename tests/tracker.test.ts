import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { CostTracker } from '../src/tracker';
import type { UsageRecord } from '../src/types';

describe('CostTracker', () => {
  let tracker: CostTracker;
  const usageCallback: UsageRecord[] = [];

  beforeEach(() => {
    usageCallback.length = 0;
    tracker = new CostTracker({
      store: 'memory',
      onUsage: (record) => usageCallback.push(record),
    });
  });

  describe('track()', () => {
    it('should track a request with manual token counts', () => {
      const record = tracker.track('openai', 'gpt-4o', {
        inputTokens: 1000,
        outputTokens: 500,
      });

      expect(record.provider).toBe('openai');
      expect(record.model).toBe('gpt-4o');
      expect(record.inputTokens).toBe(1000);
      expect(record.outputTokens).toBe(500);
      expect(record.totalTokens).toBe(1500);
      expect(record.inputCost).toBeCloseTo(0.0025, 6);
      expect(record.outputCost).toBeCloseTo(0.005, 6);
      expect(record.totalCost).toBeCloseTo(0.0075, 6);
    });

    it('should fire onUsage callback', () => {
      tracker.track('openai', 'gpt-4o', { inputTokens: 100, outputTokens: 50 });
      expect(usageCallback).toHaveLength(1);
      expect(usageCallback[0].provider).toBe('openai');
    });

    it('should store as lastRecord', () => {
      const record = tracker.track('openai', 'gpt-4o', { inputTokens: 100, outputTokens: 50 });
      expect(tracker.lastRecord()).toBe(record);
    });

    it('should handle unknown model gracefully', () => {
      const record = tracker.track('openai', 'fake-model-xyz', {
        inputTokens: 100,
        outputTokens: 50,
      });
      expect(record.totalCost).toBe(0);
    });
  });

  describe('trackResponse()', () => {
    it('should parse OpenAI response', () => {
      const response = {
        model: 'gpt-4o',
        usage: { prompt_tokens: 200, completion_tokens: 100, total_tokens: 300 },
      };
      const record = tracker.trackResponse('openai', response);
      expect(record).not.toBeNull();
      expect(record!.inputTokens).toBe(200);
      expect(record!.outputTokens).toBe(100);
    });

    it('should parse Anthropic response', () => {
      const response = {
        model: 'claude-3-5-sonnet-20241022',
        usage: { input_tokens: 150, output_tokens: 75 },
      };
      const record = tracker.trackResponse('anthropic', response);
      expect(record).not.toBeNull();
      expect(record!.inputTokens).toBe(150);
    });

    it('should auto-detect provider from response shape', () => {
      const geminiResponse = {
        usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 50, totalTokenCount: 150 },
        modelVersion: 'gemini-2.5-flash',
      };
      const record = tracker.trackResponse(geminiResponse);
      expect(record).not.toBeNull();
      expect(record!.provider).toBe('gemini');
    });

    it('should return null for response without usage', () => {
      const record = tracker.trackResponse('openai', { model: 'gpt-4o' });
      expect(record).toBeNull();
    });
  });

  describe('summary()', () => {
    it('should return empty summary with no records', async () => {
      const summary = await tracker.summary();
      expect(summary.totalCost).toBe(0);
      expect(summary.requestCount).toBe(0);
    });

    it('should aggregate multiple records', async () => {
      tracker.track('openai', 'gpt-4o', { inputTokens: 1000, outputTokens: 500 });
      tracker.track('openai', 'gpt-4o', { inputTokens: 2000, outputTokens: 1000 });

      const summary = await tracker.summary();
      expect(summary.requestCount).toBe(2);
      expect(summary.totalInputTokens).toBe(3000);
      expect(summary.totalOutputTokens).toBe(1500);
      expect(summary.totalCost).toBeGreaterThan(0);
    });

    it('should break down by provider', async () => {
      tracker.track('openai', 'gpt-4o', { inputTokens: 100, outputTokens: 50 });
      tracker.track('anthropic', 'claude-sonnet-4', { inputTokens: 100, outputTokens: 50 });

      const summary = await tracker.summary();
      expect(Object.keys(summary.byProvider)).toHaveLength(2);
      expect(summary.byProvider['openai'].requestCount).toBe(1);
      expect(summary.byProvider['anthropic'].requestCount).toBe(1);
    });

    it('should break down by model', async () => {
      tracker.track('openai', 'gpt-4o', { inputTokens: 100, outputTokens: 50 });
      tracker.track('openai', 'gpt-4o-mini', { inputTokens: 100, outputTokens: 50 });

      const summary = await tracker.summary();
      expect(Object.keys(summary.byModel)).toHaveLength(2);
    });

    it('should filter summary by provider', async () => {
      tracker.track('openai', 'gpt-4o', { inputTokens: 100, outputTokens: 50 });
      tracker.track('anthropic', 'claude-sonnet-4', { inputTokens: 100, outputTokens: 50 });

      const summary = await tracker.summary({ provider: 'openai' });
      expect(summary.requestCount).toBe(1);
    });
  });

  describe('export()', () => {
    it('should export as JSON', async () => {
      tracker.track('openai', 'gpt-4o', { inputTokens: 100, outputTokens: 50 });
      const json = await tracker.export('json');
      const parsed = JSON.parse(json);
      expect(parsed).toHaveLength(1);
      expect(parsed[0].provider).toBe('openai');
    });

    it('should export as CSV', async () => {
      tracker.track('openai', 'gpt-4o', { inputTokens: 100, outputTokens: 50 });
      const csv = await tracker.export('csv');
      const lines = csv.split('\n');
      expect(lines).toHaveLength(2); // header + 1 row
      expect(lines[0]).toContain('provider');
      expect(lines[1]).toContain('openai');
    });
  });

  describe('reset()', () => {
    it('should clear all records', async () => {
      tracker.track('openai', 'gpt-4o', { inputTokens: 100, outputTokens: 50 });
      await tracker.reset();
      const summary = await tracker.summary();
      expect(summary.requestCount).toBe(0);
      expect(tracker.lastRecord()).toBeNull();
    });
  });

  describe('addPricing()', () => {
    it('should add custom pricing at runtime', () => {
      tracker.addPricing([
        { provider: 'custom-llm', model: 'my-model', inputPer1M: 0.5, outputPer1M: 1.0 },
      ]);
      const record = tracker.track('custom-llm', 'my-model', {
        inputTokens: 1_000_000,
        outputTokens: 1_000_000,
      });
      expect(record.inputCost).toBeCloseTo(0.5, 4);
      expect(record.outputCost).toBeCloseTo(1.0, 4);
    });
  });
});
