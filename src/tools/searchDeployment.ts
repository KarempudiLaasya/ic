import { ToolDecorator as Tool, ExecutionContext, z } from '@nitrostack/core';
import * as fs from 'fs';
import * as path from 'path';

export class SearchDeploymentsTool {

  @Tool({
    name: 'search_deployments',

    description:
      'Find deployments that occurred before an incident',

    inputSchema: z.object({

      incident_time: z.string(),

      environment: z.string()
        .optional(),

      limit: z.number()
        .optional()
    })
  })

  async searchDeployments(
    input: any,
    ctx: ExecutionContext
  ) {

    ctx.logger.info(
      'Searching deployments',
      input
    );

    const filePath = path.join(
      process.cwd(),
      'src',
      'data',
      'deployments.json'
    );

    const data = JSON.parse(
      fs.readFileSync(filePath, 'utf-8')
    );

    let deployments =
      data.deployments || [];

    const incidentTime =
      new Date(input.incident_time).getTime();

    deployments =
      deployments.filter((deployment: any) =>

        new Date(
          deployment.timestamp
        ).getTime() <= incidentTime

      );

    if (input.environment) {

      deployments =
        deployments.filter((deployment: any) =>

          deployment.environment
            ?.toLowerCase() ===
          input.environment.toLowerCase()

        );
    }

    deployments.sort(
      (a: any, b: any) =>

        new Date(b.timestamp).getTime() -
        new Date(a.timestamp).getTime()
    );

    const limit =
      input.limit || 5;

    return {

      status: 'success',

      service:
        data.service,

      deployments:
        deployments.slice(0, limit)
    };
  }
}