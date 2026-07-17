import {
  ToolDecorator as Tool,
  ExecutionContext,
  z
} from '@nitrostack/core';

export class GenerateRootCauseTool {

  @Tool({

    name:
      'generate_root_cause',

    description:
      'Analyze correlated incident evidence and generate a likely root cause with a confidence score',

    inputSchema:
      z.object({

        deployment:
          z.any()
            .optional(),

        commits:
          z.array(z.any())
            .optional(),

        logs:
          z.array(z.any())
            .optional(),

        slack_messages:
          z.array(z.any())
            .optional(),

        similar_incidents:
          z.array(z.any())
            .optional()

      })

  })

  async generateRootCause(
    input: any,
    ctx: ExecutionContext
  ) {

    ctx.logger.info(
      'Generating root cause analysis'
    );


    let confidence = 20;

    const evidence: string[] = [];

    let suspectedCause =
      'Insufficient evidence to determine root cause';


    // -------------------------------------------
    // Deployment evidence
    // -------------------------------------------

    if (input.deployment) {

      confidence += 15;

      evidence.push(
        `Recent deployment ${input.deployment.deployment_id} occurred before the incident`
      );

    }


    // -------------------------------------------
    // Commit evidence
    // -------------------------------------------

    const riskyCommit =
      input.commits?.find(
        (commit: any) =>

          commit.diff_summary
            ?.toLowerCase()
            .includes('pool_size')

      );


    if (riskyCommit) {

      confidence += 30;

      suspectedCause =
        'Database connection pool configuration was reduced during a recent configuration change';

      evidence.push(
        `Commit ${riskyCommit.sha} changed the database connection pool configuration`
      );

      if (!riskyCommit.tests_added) {

        confidence += 5;

        evidence.push(
          'The configuration change had no new test coverage'
        );

      }

    }


    // -------------------------------------------
    // Log evidence
    // -------------------------------------------

    const poolErrors =
      input.logs?.filter(
        (log: any) => {

          const text =
            (
              log.message ||
              log.text ||
              ''
            ).toLowerCase();

          return (

            text.includes('pool') ||

            text.includes(
              'connection timed out'
            )

          );

        }
      ) || [];


    if (poolErrors.length > 0) {

      confidence += 15;

      evidence.push(
        'System logs contain connection pool exhaustion or timeout errors'
      );

    }


    // -------------------------------------------
    // Slack evidence
    // -------------------------------------------

    const slackEvidence =
      input.slack_messages?.some(
        (message: any) =>

          message.text
            ?.toLowerCase()
            .includes('pool_size')

          ||

          message.text
            ?.toLowerCase()
            .includes('pool exhausted')

      );


    if (slackEvidence) {

      confidence += 10;

      evidence.push(
        'Incident responders observed database connection pool exhaustion'
      );

    }


    // -------------------------------------------
    // Historical evidence
    // -------------------------------------------

    if (
      input.similar_incidents &&
      input.similar_incidents.length > 0
    ) {

      confidence += 5;

      evidence.push(
        `Similar historical incident found: ${input.similar_incidents[0].incident_id}`
      );

    }


    confidence =
      Math.min(
        confidence,
        99
      );


    return {

      status:
        'success',

      root_cause:
        suspectedCause,

      confidence_score:
        confidence,

      evidence

    };
  }
}