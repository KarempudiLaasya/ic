import {
  ToolDecorator as Tool,
  ExecutionContext,
  z
} from '@nitrostack/core';

import {
  SearchLogsTool
} from './searchLogs';

import {
  SearchDeploymentsTool
} from './searchDeployment';

import {
  SearchCommitsTool
} from './searchCommits';

import {
  SearchSlackTool
} from './searchSlack';

import {
  MatchPastIncidentsTool
} from './matchPastIncidents';

import {
  GenerateRootCauseTool
} from './generateRootCause';

import {
  RecommendActionsTool
} from './recommendActions';


export class InvestigateIncidentTool {


  @Tool({

    name:
      'investigate_incident',

    description:
      'Run an orchestrated AI incident investigation, perform intelligent root cause analysis and recommend recovery actions',

    inputSchema:
      z.object({

        service:
          z.string(),

        incident_time:
          z.string(),

        symptom:
          z.string()

      })

  })


  async investigateIncident(
    input: any,
    ctx: ExecutionContext
  ) {


    ctx.logger.info(
      'Starting intelligent incident investigation',
      input
    );


    // Create tool instances

    const logsTool =
      new SearchLogsTool();

    const deploymentsTool =
      new SearchDeploymentsTool();

    const commitsTool =
      new SearchCommitsTool();

    const slackTool =
      new SearchSlackTool();

    const historyTool =
      new MatchPastIncidentsTool();

    const rcaTool =
      new GenerateRootCauseTool();

    const actionTool =
      new RecommendActionsTool();



    // =====================================================
    // STEP 1 - Search Logs
    // =====================================================

    const logsResult =
      await logsTool.searchLogs(

        {
          service:
            input.service,

          keyword:
            input.symptom
        },

        ctx

      );



    // =====================================================
    // STEP 2 - Find recent deployment
    // =====================================================

    const deploymentResult =
      await deploymentsTool
        .searchDeployments(

          {
            incident_time:
              input.incident_time,

            environment:
              'production',

            limit:
              3
          },

          ctx

        );


    const recentDeployment =
      deploymentResult
        .deployments?.[0];



    // =====================================================
    // STEP 3 - Find commits included in deployment
    // =====================================================

    const commitShas =
      recentDeployment
        ?.included_commits || [];


    const commitResult =
      await commitsTool
        .searchCommits(

          {
            commit_shas:
              commitShas
          },

          ctx

        );



    // =====================================================
    // STEP 4 - Search Slack
    // =====================================================

    const slackResult =
      await slackTool
        .searchSlack(

          {
            after_time:
              input.incident_time
          },

          ctx

        );



    // =====================================================
    // STEP 5 - Find similar historical incidents
    // =====================================================

    const historyResult =
      await historyTool
        .matchPastIncidents(

          {
            service:
              input.service,

            keyword:
              input.symptom
          },

          ctx

        );



    // =====================================================
    // STEP 6 - INTELLIGENT ROOT CAUSE ANALYSIS
    // =====================================================

    const rcaResult =
      await rcaTool
        .generateRootCause(

          {
            deployment:
              recentDeployment,

            commits:
              commitResult.commits,

            logs:
              logsResult.logs,

            slack_messages:
              slackResult.messages,

            similar_incidents:
              historyResult
                .similar_incidents

          },

          ctx

        );



    // =====================================================
    // STEP 7 - RECOMMEND RECOVERY ACTIONS
    // =====================================================

    const actionResult =
      await actionTool
        .recommendActions(

          {
            root_cause:
              rcaResult.root_cause,

            deployment:
              recentDeployment,

            similar_incidents:
              historyResult
                .similar_incidents

          },

          ctx

        );



    // =====================================================
    // FINAL INCIDENT REPORT
    // =====================================================

    return {

      status:
        'investigation_complete',


      incident: {

        service:
          input.service,

        incident_time:
          input.incident_time,

        symptom:
          input.symptom

      },


      root_cause_analysis: {

        root_cause:
          rcaResult.root_cause,

        confidence_score:
          rcaResult.confidence_score,

        evidence:
          rcaResult.evidence

      },


      recommended_actions:
        actionResult.actions,


      supporting_data: {

        logs:
          logsResult.logs,

        deployment:
          recentDeployment,

        commits:
          commitResult.commits,

        slack_messages:
          slackResult.messages,

        similar_incidents:
          historyResult
            .similar_incidents

      }

    };

  }

}