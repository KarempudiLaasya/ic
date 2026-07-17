import {
  ToolDecorator as Tool,
  ExecutionContext,
  z
} from '@nitrostack/core';


export class RecommendActionsTool {

  @Tool({

    name:
      'recommend_actions',

    description:
      'Recommend safe recovery actions based on the identified root cause',

    inputSchema:
      z.object({

        root_cause:
          z.string(),

        deployment:
          z.any()
            .optional(),

        similar_incidents:
          z.array(z.any())
            .optional()

      })

  })


  async recommendActions(
    input: any,
    ctx: ExecutionContext
  ) {

    ctx.logger.info(
      'Generating recovery recommendations'
    );


    const actions: any[] = [];


    // Database pool issue

    if (
      input.root_cause
        .toLowerCase()
        .includes('connection pool')
    ) {

      if (
        input.deployment
          ?.rollback_available
      ) {

        actions.push({

          priority: 1,

          action:
            `Rollback deployment ${input.deployment.deployment_id}`,

          reason:
            'The deployment introduced a likely database connection pool configuration issue',

          requires_human_approval:
            true

        });

      }


      actions.push({

        priority: 2,

        action:
          'Restore the previous production database connection pool configuration',

        reason:
          'Increase the connection pool to the last known healthy configuration',

        requires_human_approval:
          true

      });


      actions.push({

        priority: 3,

        action:
          'Add automated load testing and configuration validation to CI',

        reason:
          'Prevent similar configuration regressions',

        requires_human_approval:
          false

      });

    }


    return {

      status:
        'success',

      actions

    };

  }
}