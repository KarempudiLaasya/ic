import { ResourceDecorator as Resource, ExecutionContext } from '@nitrostack/core';
import { IncidentCommanderService } from './incident-commander.service.js';

export class IncidentCommanderResources {
  constructor(private incidentService: IncidentCommanderService) {}

  @Resource({
    uri: 'incident://github/commits',
    name: 'GitHub Commits',
    description: 'Recent commits for the affected service',
    mimeType: 'application/json',
  })
  async commitsResource(uri: string) {
    return {
      contents: [
        { uri, mimeType: 'application/json', text: JSON.stringify(this.incidentService.getCommits(), null, 2) },
      ],
    };
  }

  @Resource({
    uri: 'incident://deploys/history',
    name: 'Deployment History',
    description: 'Deployment timeline for the affected service',
    mimeType: 'application/json',
  })
  async deploysResource(uri: string) {
    return {
      contents: [
        { uri, mimeType: 'application/json', text: JSON.stringify(this.incidentService.getDeployments(), null, 2) },
      ],
    };
  }

  @Resource({
    uri: 'incident://jira/tickets',
    name: 'Jira Tickets',
    description: 'Bug tracker tickets relevant to the incident',
    mimeType: 'application/json',
  })
  async jiraResource(uri: string) {
    return {
      contents: [
        { uri, mimeType: 'application/json', text: JSON.stringify(this.incidentService.getJiraTickets(), null, 2) },
      ],
    };
  }

  @Resource({
    uri: 'incident://slack/incident-response',
    name: 'Slack Thread',
    description: 'Team discussion during the incident',
    mimeType: 'application/json',
  })
  async slackResource(uri: string) {
    return {
      contents: [
        { uri, mimeType: 'application/json', text: JSON.stringify(this.incidentService.getSlackMessages(), null, 2) },
      ],
    };
  }

  @Resource({
    uri: 'incident://logs/service',
    name: 'Application Logs',
    description: 'Error and info logs around the incident window',
    mimeType: 'application/json',
  })
  async logsResource(uri: string) {
    return {
      contents: [
        { uri, mimeType: 'application/json', text: JSON.stringify(this.incidentService.getLogs(), null, 2) },
      ],
    };
  }

  @Resource({
    uri: 'incident://metrics/service',
    name: 'Monitoring Metrics',
    description: 'Time-series metrics around the incident window',
    mimeType: 'application/json',
  })
  async metricsResource(uri: string) {
    return {
      contents: [
        { uri, mimeType: 'application/json', text: JSON.stringify(this.incidentService.getMetrics(), null, 2) },
      ],
    };
  }

  @Resource({
    uri: 'incident://incidents/history',
    name: 'Past Incidents',
    description: 'Historical incident database for similarity matching',
    mimeType: 'application/json',
  })
  async pastIncidentsResource(uri: string) {
    return {
      contents: [
        { uri, mimeType: 'application/json', text: JSON.stringify(this.incidentService.getPastIncidents(), null, 2) },
      ],
    };
  }
}