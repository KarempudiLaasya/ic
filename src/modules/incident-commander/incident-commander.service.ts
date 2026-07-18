import { Injectable } from '@nitrostack/core';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
// src/modules/incident-commander -> src/data
const DATA_DIR = join(__dirname, '../../data');

@Injectable()
export class IncidentCommanderService {
  private load<T = any>(filename: string): T {
    const path = join(DATA_DIR, filename);
    const raw = readFileSync(path, 'utf-8');
    return JSON.parse(raw) as T;
  }

  getCommits() {
    return this.load('commits.json');
  }

  getDeployments() {
    return this.load('deployments.json');
  }

  getJiraTickets() {
    return this.load('jira.json');
  }

  getSlackMessages() {
    return this.load('slack.json');
  }

  getLogs() {
    return this.load('logs.json');
  }

  getMetrics() {
    return this.load('metrics.json');
  }

  getPastIncidents() {
    return this.load('incidents.json');
  }

  searchJira(keyword: string) {
    const data = this.getJiraTickets();
    if (!keyword) return data.tickets;
    const kw = keyword.toLowerCase();
    return data.tickets.filter(
      (t: any) =>
        t.title.toLowerCase().includes(kw) ||
        t.description.toLowerCase().includes(kw) ||
        t.labels.some((l: string) => l.toLowerCase().includes(kw))
    );
  }

  queryLogs(errorPattern: string) {
    const data = this.getLogs();
    let entries = data.entries;
    if (errorPattern) {
      const pat = errorPattern.toLowerCase();
      entries = entries.filter((e: any) => e.message.toLowerCase().includes(pat));
    }
    return {
      service: data.service,
      entries,
      error_signature_count: data.error_signature_count,
      note: data.note_for_agent,
    };
  }

  findSimilarIncidents(symptomKeywords: string) {
    const data = this.getPastIncidents();
    if (!symptomKeywords) return data.incidents;
    const kws = symptomKeywords.split(',').map((k) => k.trim().toLowerCase());
    const scored = data.incidents.map((inc: any) => {
      const haystack = [inc.title, inc.root_cause, ...inc.symptoms, ...inc.tags]
        .join(' ')
        .toLowerCase();
      const score = kws.filter((k) => haystack.includes(k)).length;
      return { score, inc };
    });
    return scored
      .filter((s: any) => s.score > 0)
      .sort((a: any, b: any) => b.score - a.score)
      .map((s: any) => s.inc);
  }

  diagnoseRootCause() {
    const commits = this.getCommits();
    const deployments = this.getDeployments();
    const logs = this.getLogs();
    const jira = this.getJiraTickets();
    const pastIncidents = this.getPastIncidents();

    const latestDeploy = [...deployments.deployments].sort(
      (a: any, b: any) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    )[0];

    const suspectCommits = commits.commits.filter((c: any) =>
      latestDeploy.included_commits.includes(c.sha)
    );

    const errorCounts = Object.entries(logs.error_signature_count || {});
    const topError = errorCounts.sort((a: any, b: any) => b[1] - a[1])[0] ?? ['', 0];

    return {
      most_recent_deploy: latestDeploy,
      commits_in_that_deploy: suspectCommits,
      dominant_error_signature: { message: topError[0], count: topError[1] },
      corroborating_jira_tickets: jira.tickets.filter((t: any) => t.status !== 'Closed'),
      similar_past_incidents: pastIncidents.incidents.slice(0, 1),
      guidance:
        'Cross-reference: does a commit in the most recent deploy plausibly cause the dominant error signature? Check corroborating Jira tickets filed before the incident, and compare against similar past incidents for a resolution pattern.',
    };
  }
}