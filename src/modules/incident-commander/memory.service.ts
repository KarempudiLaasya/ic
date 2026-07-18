import { Injectable } from '@nitrostack/core';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { randomUUID } from 'node:crypto';

const __dirname = dirname(fileURLToPath(import.meta.url));
// src/modules/incident-commander -> src/data
const MEMORY_PATH = join(__dirname, '../../data/memory.json');

export interface IncidentMemoryRecord {
  id: string;
  symptom: string;
  service: string;
  root_cause_summary: string;
  recommended_action: string;
  evidence: unknown;
  tags: string[];
  resolved_at: string;
  times_matched: number;
}

interface MatchResult {
  record: IncidentMemoryRecord;
  score: number;
}

/**
 * Persistent, file-backed memory of previously solved incidents.
 * Survives application restarts because it reads/writes a JSON file on disk
 * (src/data/memory.json) rather than keeping state only in process memory.
 */
@Injectable()
export class MemoryService {
  private ensureStore(): void {
    const dir = dirname(MEMORY_PATH);
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
    }
    if (!existsSync(MEMORY_PATH)) {
      writeFileSync(MEMORY_PATH, '[]', 'utf-8');
    }
  }

  private readAll(): IncidentMemoryRecord[] {
    this.ensureStore();
    const raw = readFileSync(MEMORY_PATH, 'utf-8');
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      // Corrupt or empty file — treat as no memory rather than crashing.
      return [];
    }
  }

  private writeAll(records: IncidentMemoryRecord[]): void {
    this.ensureStore();
    writeFileSync(MEMORY_PATH, JSON.stringify(records, null, 2), 'utf-8');
  }

  private tokenize(text: string): string[] {
    return text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 2);
  }

  /**
   * Searches stored incident memory for records similar to the given
   * symptom/service description. Returns matches sorted best-first.
   * A record counts as a "match" once its score crosses MIN_SCORE.
   */
  search(symptom: string, service?: string, minScore = 2): MatchResult[] {
    const records = this.readAll();
    const queryTokens = new Set([
      ...this.tokenize(symptom),
      ...(service ? this.tokenize(service) : []),
    ]);

    const scored: MatchResult[] = records.map((record) => {
      const haystackTokens = new Set([
        ...this.tokenize(record.symptom),
        ...this.tokenize(record.service),
        ...this.tokenize(record.root_cause_summary),
        ...record.tags.flatMap((t) => this.tokenize(t)),
      ]);

      let overlap = 0;
      for (const t of queryTokens) {
        if (haystackTokens.has(t)) overlap++;
      }
      // Exact service match is a strong signal, weight it extra.
      if (service && record.service.toLowerCase() === service.toLowerCase()) {
        overlap += 2;
      }
      return { record, score: overlap };
    });

    return scored
      .filter((s) => s.score >= minScore)
      .sort((a, b) => b.score - a.score);
  }

  /**
   * Persists a newly solved incident to memory so future investigations
   * of similar incidents can be answered instantly from cache.
   */
  save(entry: Omit<IncidentMemoryRecord, 'id' | 'resolved_at' | 'times_matched'>): IncidentMemoryRecord {
    const records = this.readAll();
    const record: IncidentMemoryRecord = {
      ...entry,
      id: randomUUID(),
      resolved_at: new Date().toISOString(),
      times_matched: 0,
    };
    records.push(record);
    this.writeAll(records);
    return record;
  }

  /** Increments the reuse counter when a stored record is served as a match. */
  recordMatchUsed(id: string): void {
    const records = this.readAll();
    const idx = records.findIndex((r) => r.id === id);
    if (idx !== -1) {
      records[idx].times_matched += 1;
      this.writeAll(records);
    }
  }

  getAll(): IncidentMemoryRecord[] {
    return this.readAll();
  }
}