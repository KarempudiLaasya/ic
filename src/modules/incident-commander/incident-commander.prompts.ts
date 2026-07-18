import { PromptDecorator as Prompt } from '@nitrostack/core';

export class IncidentCommanderPrompts {
  @Prompt({
    name: 'investigate_incident',
    description: 'Chain all tools to investigate an active incident end-to-end.',
    arguments: [
      { name: 'symptom', description: 'What the engineer is observing, e.g. "payment service is failing"', required: true },
    ],
  })
  async investigateIncident(args: { symptom: string }) {
    return {
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text:
              `An engineer reports: "${args.symptom}". Investigate using the available tools: ` +
              `1) call diagnose_root_cause for a fast triage, 2) call get_metrics to confirm the timeline of impact, ` +
              `3) call query_logs to find the exact error signature, 4) call find_similar_incidents to check for precedent, ` +
              `5) call search_jira to check for related tickets. Conclude with a root cause, confidence level, ` +
              `evidence trail, and a recommended next action.`,
          },
        },
      ],
    };
  }

  @Prompt({
    name: 'incident_summary_for_leadership',
    description: 'Produce a plain-English incident digest for a non-technical audience.',
    arguments: [],
  })
  async incidentSummaryForLeadership() {
    return {
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text:
              'Using the incident data available via the tools, write a 4-6 sentence summary for company ' +
              'leadership: what broke, customer impact, root cause in plain English (no jargon), how it was ' +
              'fixed, and what is being done to prevent recurrence.',
          },
        },
      ],
    };
  }
}