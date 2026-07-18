import { ToolDecorator as Tool, ExecutionContext } from '@nitrostack/core';
import { z } from 'zod';
import { MemoryService } from './memory.service.js';
import { IncidentCommanderService } from './incident-commander.service.js';

export class MemoryTools {
  constructor(
    private memoryService: MemoryService,
    private incidentService: IncidentCommanderService
  ) {}

  @Tool({
    name: 'search_incident_memory',
    description:
      'Search persistent memory of previously solved incidents for matches to the given symptom/service. ' +
      'Always call this BEFORE running a full investigation — if a good match exists, reuse it instead of ' +
      're-diagnosing from scratch.',
    inputSchema: z.object({
      symptom: z.string().describe('What the engineer is observing, e.g. "payment service timing out"'),
      service: z.string().optional().describe('Affected service name, if known'),
    }),
  })
  async searchIncidentMemory(input: { symptom: string; service?: string }, ctx: ExecutionContext) {
    const matches = this.memoryService.search(input.symptom, input.service);
    ctx.logger.info('Searched incident memory', { symptom: input.symptom, matchCount: matches.length });
    return {
      found: matches.length > 0,
      matches: matches.map((m) => ({ score: m.score, record: m.record })),
    };
  }

  @Tool({
    name: 'diagnose_with_memory',
    description:
      'Full incident diagnosis with persistent memory. Checks memory for a similar past incident first; ' +
      'if found, returns that cached solution immediately. If not found, runs the normal diagnose_root_cause ' +
      'investigation and saves the new solution to memory for next time. Call this instead of ' +
      'diagnose_root_cause directly when you want memory-backed diagnosis.',
    inputSchema: z.object({
      symptom: z.string().describe('What the engineer is observing, e.g. "payment service timing out"'),
      service: z.string().optional().describe('Affected service name, if known'),
    }),
    examples: {
      request: { symptom: 'payment service is failing', service: 'payment-service' },
      response: {
        source: 'memory',
        root_cause_summary: 'DB connection pool misconfiguration...',
      },
    },
  })
  async diagnoseWithMemory(input: { symptom: string; service?: string }, ctx: ExecutionContext) {
    // 1. Always search memory first.
    const matches = this.memoryService.search(input.symptom, input.service);

    if (matches.length > 0) {
      const best = matches[0];
      this.memoryService.recordMatchUsed(best.record.id);
      ctx.logger.info('Resolved from memory', { id: best.record.id, score: best.score });
      return {
        source: 'memory',
        confidence: best.score >= 5 ? 'high' : 'medium',
        match_score: best.score,
        root_cause_summary: best.record.root_cause_summary,
        recommended_action: best.record.recommended_action,
        evidence: best.record.evidence,
        originally_resolved_at: best.record.resolved_at,
        times_reused: best.record.times_matched + 1,
        note: 'This diagnosis was served from persistent memory of a previously solved, similar incident.',
      };
    }

    // 2. No match — run the normal investigation (reuses your existing service, unmodified).
    ctx.logger.info('No memory match, running full investigation');
    const diagnosis = this.incidentService.diagnoseRootCause();

    const rootCauseSummary =
      diagnosis.commits_in_that_deploy?.[0]?.diff_summary ??
      diagnosis.dominant_error_signature?.message ??
      'See evidence for details';
    const recommendedAction = diagnosis.guidance ?? 'Roll back the most recent deploy and investigate the flagged commit.';

    // 3. Save the new solution to memory for next time.
    const tags = [
      input.service ?? '',
      diagnosis.most_recent_deploy?.deployment_id ?? '',
      diagnosis.dominant_error_signature?.message ?? '',
    ].filter(Boolean);

    const saved = this.memoryService.save({
      symptom: input.symptom,
      service: input.service ?? 'unknown',
      root_cause_summary: rootCauseSummary,
      recommended_action: recommendedAction,
      evidence: diagnosis,
      tags,
    });

    return {
      source: 'fresh_investigation',
      confidence: 'investigated',
      root_cause_summary: rootCauseSummary,
      recommended_action: recommendedAction,
      evidence: diagnosis,
      saved_to_memory_id: saved.id,
      note: 'No similar past incident found in memory. Ran full investigation and saved this solution for future reuse.',
    };
  }

  @Tool({
    name: 'list_incident_memory',
    description: 'List all incidents currently stored in persistent memory, most recent first.',
    inputSchema: z.object({}),
  })
  async listIncidentMemory() {
    const all = this.memoryService.getAll();
    return {
      count: all.length,
      records: [...all].sort((a, b) => new Date(b.resolved_at).getTime() - new Date(a.resolved_at).getTime()),
    };
  }
}