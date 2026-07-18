import { ToolDecorator as Tool, ExecutionContext } from '@nitrostack/core';
import { z } from 'zod';
import { IncidentCommanderService } from './incident-commander.service.js';

export class IncidentCommanderTools {
  constructor(private incidentService: IncidentCommanderService) {}

  @Tool({
    name: 'get_recent_commits',
    description:
      'Get recent GitHub commits for the affected service, including diff summaries, test coverage, and review time.',
    inputSchema: z.object({}),
  })
  async getRecentCommits(_input: any, ctx: ExecutionContext) {
    ctx.logger.info('Fetching recent commits');
    return this.incidentService.getCommits();
  }

  @Tool({
    name: 'get_deploy_timeline',
    description: 'Get the deployment history for the service, most recent first.',
    inputSchema: z.object({}),
  })
  async getDeployTimeline() {
    return this.incidentService.getDeployments();
  }

  @Tool({
    name: 'search_jira',
    description:
      'Search Jira tickets by keyword in title/description/labels. Empty keyword returns all tickets.',
    inputSchema: z.object({
      keyword: z.string().default('').describe('Keyword to search for'),
    }),
  })
  async searchJira(input: { keyword: string }) {
    return { matches: this.incidentService.searchJira(input.keyword) };
  }

  @Tool({
    name: 'get_slack_thread',
    description: 'Get the #incident-response Slack thread in chronological order.',
    inputSchema: z.object({}),
  })
  async getSlackThread() {
    return this.incidentService.getSlackMessages();
  }

  @Tool({
    name: 'query_logs',
    description:
      'Query application logs, optionally filtered to lines containing errorPattern (case-insensitive).',
    inputSchema: z.object({
      errorPattern: z.string().default('').describe('Substring to filter log messages by'),
    }),
  })
  async queryLogs(input: { errorPattern: string }) {
    return this.incidentService.queryLogs(input.errorPattern);
  }

  @Tool({
    name: 'get_metrics',
    description:
      'Get the monitoring metrics time series (error rate, latency, resource utilization, throughput).',
    inputSchema: z.object({}),
  })
  async getMetrics() {
    return this.incidentService.getMetrics();
  }

  @Tool({
    name: 'find_similar_incidents',
    description:
      'Search historical incidents by comma-separated symptom keywords, e.g. "timeout,connection pool". Ranked by relevance.',
    inputSchema: z.object({
      symptomKeywords: z.string().default('').describe('Comma-separated keywords'),
    }),
  })
  async findSimilarIncidents(input: { symptomKeywords: string }) {
    return { matches: this.incidentService.findSimilarIncidents(input.symptomKeywords) };
  }

  @Tool({
    name: 'diagnose_root_cause',
    description:
      'Orchestrator tool: pulls commits, deploys, logs, Jira, and past incidents together and returns a ranked root-cause hypothesis. Call this first for fast triage.',
    inputSchema: z.object({}),
    examples: {
      request: {},
      response: {
        most_recent_deploy: { deployment_id: 'deploy-8841' },
        dominant_error_signature: { message: 'QueuePool limit...', count: 187 },
      },
    },
  })
  async diagnoseRootCause(_input: any, ctx: ExecutionContext) {
    ctx.logger.info('Running root cause diagnosis');
    return this.incidentService.diagnoseRootCause();
  }
}