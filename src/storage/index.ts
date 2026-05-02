import type { StorageAdapter, CostTrackerConfig } from '../types.js';
import { MemoryStore } from './memory.js';
import { JsonFileStore } from './json-file.js';

export { MemoryStore } from './memory.js';
export { JsonFileStore } from './json-file.js';

/** Create a storage backend from config. */
export function createStore(config?: CostTrackerConfig): StorageAdapter {
  if (!config?.store || config.store === 'memory') {
    return new MemoryStore(config?.maxRecords);
  }
  if (config.store === 'json-file') {
    return new JsonFileStore(config.storePath);
  }
  // Custom adapter passed directly
  return config.store;
}
