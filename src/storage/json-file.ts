import { writeFile, readFile, access, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import type { StorageAdapter, UsageRecord, QueryFilter } from '../types.js';
import { applyFilter } from './memory.js';

/**
 * JSON Lines file storage backend.
 * Appends one JSON record per line — fast writes, lazy reads.
 * Node.js only (uses fs/promises).
 */
export class JsonFileStore implements StorageAdapter {
  private readonly filePath: string;
  private cache: UsageRecord[] | null = null;

  constructor(filePath: string = './llm-costs.jsonl') {
    this.filePath = filePath;
  }

  async save(record: UsageRecord): Promise<void> {
    // Ensure directory exists
    await this.ensureDir();

    const line = JSON.stringify(record) + '\n';

    // Append to file
    try {
      const existing = await this.readFileContent();
      await writeFile(this.filePath, existing + line, 'utf-8');
    } catch {
      // File doesn't exist yet — create it
      await writeFile(this.filePath, line, 'utf-8');
    }

    // Invalidate cache
    if (this.cache) {
      this.cache.push(record);
    }
  }

  async getAll(filter?: QueryFilter): Promise<UsageRecord[]> {
    if (!this.cache) {
      this.cache = await this.loadFromFile();
    }

    if (filter) {
      return applyFilter(this.cache, filter);
    }
    return [...this.cache];
  }

  async clear(): Promise<void> {
    try {
      await writeFile(this.filePath, '', 'utf-8');
    } catch {
      // File may not exist — that's fine
    }
    this.cache = [];
  }

  private async loadFromFile(): Promise<UsageRecord[]> {
    try {
      const content = await this.readFileContent();
      if (!content.trim()) return [];

      return content
        .trim()
        .split('\n')
        .filter((line) => line.trim())
        .map((line) => {
          try {
            return JSON.parse(line) as UsageRecord;
          } catch {
            return null;
          }
        })
        .filter((r): r is UsageRecord => r !== null);
    } catch {
      return [];
    }
  }

  private async readFileContent(): Promise<string> {
    try {
      await access(this.filePath);
      return await readFile(this.filePath, 'utf-8');
    } catch {
      return '';
    }
  }

  private async ensureDir(): Promise<void> {
    const dir = dirname(this.filePath);
    try {
      await access(dir);
    } catch {
      await mkdir(dir, { recursive: true });
    }
  }
}
