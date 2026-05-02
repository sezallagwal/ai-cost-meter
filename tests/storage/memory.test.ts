import { describe, it, expect, beforeEach } from 'vitest';
import { MemoryStore } from '../../src/storage/memory';

describe('MemoryStore', () => {
  let store: MemoryStore;

  beforeEach(() => {
    store = new MemoryStore(100);
  });

  const makeRecord = (overrides = {}) => ({
    id: 'test-' + Math.random().toString(36).slice(2),
    timestamp: new Date().toISOString(),
    provider: 'openai' as const,
    model: 'gpt-4o',
    inputTokens: 100,
    outputTokens: 50,
    cachedTokens: 0,
    reasoningTokens: 0,
    totalTokens: 150,
    inputCost: 0.00025,
    outputCost: 0.0005,
    totalCost: 0.00075,
    latencyMs: 500,
    ...overrides,
  });

  it('should save and retrieve records', async () => {
    const record = makeRecord();
    await store.save(record);
    const all = await store.getAll();
    expect(all).toHaveLength(1);
    expect(all[0].id).toBe(record.id);
  });

  it('should filter by provider', async () => {
    await store.save(makeRecord({ provider: 'openai' }));
    await store.save(makeRecord({ provider: 'anthropic' }));
    const filtered = await store.getAll({ provider: 'anthropic' });
    expect(filtered).toHaveLength(1);
    expect(filtered[0].provider).toBe('anthropic');
  });

  it('should filter by model', async () => {
    await store.save(makeRecord({ model: 'gpt-4o' }));
    await store.save(makeRecord({ model: 'gpt-4o-mini' }));
    const filtered = await store.getAll({ model: 'gpt-4o-mini' });
    expect(filtered).toHaveLength(1);
  });

  it('should filter by date range', async () => {
    const old = makeRecord({ timestamp: '2024-01-01T00:00:00Z' });
    const recent = makeRecord({ timestamp: new Date().toISOString() });
    await store.save(old);
    await store.save(recent);
    const filtered = await store.getAll({ from: new Date('2025-01-01') });
    expect(filtered).toHaveLength(1);
  });

  it('should respect limit', async () => {
    for (let i = 0; i < 10; i++) await store.save(makeRecord());
    const limited = await store.getAll({ limit: 3 });
    expect(limited).toHaveLength(3);
  });

  it('should evict old records when over maxRecords', async () => {
    const smallStore = new MemoryStore(5);
    for (let i = 0; i < 10; i++) {
      await smallStore.save(makeRecord({ id: `rec-${i}` }));
    }
    const all = await smallStore.getAll();
    expect(all).toHaveLength(5);
    expect(all[0].id).toBe('rec-5'); // First 5 evicted
  });

  it('should clear all records', async () => {
    await store.save(makeRecord());
    await store.save(makeRecord());
    await store.clear();
    const all = await store.getAll();
    expect(all).toHaveLength(0);
  });
});
