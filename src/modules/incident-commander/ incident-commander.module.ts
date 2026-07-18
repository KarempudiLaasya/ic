import { Module } from '@nitrostack/core';
import { IncidentCommanderTools } from './incident-commander.tools.js';
import { IncidentCommanderResources } from './incident-commander.resources.js';
import { IncidentCommanderPrompts } from './incident-commander.prompts.js';
import { IncidentCommanderService } from './incident-commander.service.js';

@Module({
  name: 'incident-commander',
  description: 'AI Incident Commander: correlates commits, deploys, logs, metrics, Jira, and Slack to diagnose incidents',
  controllers: [IncidentCommanderTools, IncidentCommanderResources, IncidentCommanderPrompts],
  providers: [IncidentCommanderService],
  imports: [],
  exports: [],
})
export class IncidentCommanderModule {}