import type { StorageAdapter, UsageRecord, QueryFilter } from '../types.js';

/**
 * In-memory storage backend.
 * Fast but ephemeral — data is lost when the process exits.
 */
export class MemoryStore implements StorageAdapter {
  private records: UsageRecord[] = [];
  private readonly maxRecords: number;

  constructor(maxRecords: number = 10_000) {
    this.maxRecords = maxRecords;
  }

  async save(record: UsageRecord): Promise<void> {
    this.records.push(record);
    // FIFO eviction if over limit
    if (this.records.length > this.maxRecords) {
      this.records = this.records.slice(-this.maxRecords);
    }
  }

  async getAll(filter?: QueryFilter): Promise<UsageRecord[]> {
    let results = this.records;
    if (filter) {
      results = applyFilter(results, filter);
    }
    return results;
  }

  async clear(): Promise<void> {
    this.records = [];
  }
}

/** Apply query filters to a list of records. */
export function applyFilter(records: UsageRecord[], filter: QueryFilter): UsageRecord[] {
  let results = records;

  if (filter.provider) {
    results = results.filter((r) => r.provider === filter.provider);
  }
  if (filter.model) {
    results = results.filter((r) => r.model === filter.model);
  }
  if (filter.from) {
    const from = filter.from.getTime();
    results = results.filter((r) => new Date(r.timestamp).getTime() >= from);
  }
  if (filter.to) {
    const to = filter.to.getTime();
    results = results.filter((r) => new Date(r.timestamp).getTime() <= to);
  }
  if (filter.limit && filter.limit > 0) {
    results = results.slice(-filter.limit);
  }

  return results;
}
