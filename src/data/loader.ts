import { readFileSync } from 'fs';
import { join } from 'path';

// Small helper so every tool reads mock JSON the exact same way.
// Swap this out later for real API calls without touching tool logic.
function load<T>(filename: string): T {
  const path = join(__dirname, filename);
  const raw = readFileSync(path, 'utf-8');
  return JSON.parse(raw) as T;
}

export interface LogEntry {
  timestamp: string;
  service: string;
  level: 'info' | 'warn' | 'error';
  message: string;
}

export interface Deployment {
  id: string;
  service: string;
  version: string;
  commitId: string;
  timestamp: string;
  deployedBy: string;
  environment: string;
  status: string;
  rollbackAvailable: boolean;
  previousVersion: string;
}

export interface Commit {
  id: string;
  shortSha: string;
  service: string;
  author: string;
  timestamp: string;
  message: string;
  filesChanged: string[];
  linesAdded: number;
  linesRemoved: number;
}

export interface SlackMessage {
  channel: string;
  timestamp: string;
  user: string;
  message: string;
}

export interface PastIncident {
  id: string;
  title: string;
  date: string;
  service: string;
  symptoms: string[];
  rootCause: string;
  resolution: string;
  resolutionTimeMinutes: number;
  tags: string[];
}

export const getLogs = () => load<LogEntry[]>('logs.json');
export const getDeployments = () => load<Deployment[]>('deployments.json');
export const getCommits = () => load<Commit[]>('commits.json');
export const getSlackMessages = () => load<SlackMessage[]>('slack.json');
export const getPastIncidents = () => load<PastIncident[]>('incidents.json');
export interface ServiceDependency {
  service: string;
  dependsOn: string[];
  avgRequestsPerMin: number;
  criticality: string;
}

export const getDependencies = () =>
  load<ServiceDependency[]>('dependencies.json');