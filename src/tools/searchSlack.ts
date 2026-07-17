import { ToolDecorator as Tool, ExecutionContext, z } from '@nitrostack/core';
import * as fs from 'fs';
import * as path from 'path';

export class SearchSlackTool {

  @Tool({
    name: 'search_slack',

    description:
      'Search incident-response Slack messages for alerts, observations and recovery actions',

    inputSchema: z.object({

      keyword:
        z.string()
          .optional(),

      after_time:
        z.string()
          .optional()
    })
  })

  async searchSlack(
    input: any,
    ctx: ExecutionContext
  ) {

    ctx.logger.info(
      'Searching Slack',
      input
    );

    const filePath = path.join(
      process.cwd(),
      'src',
      'data',
      'slack_messages.json'
    );

    const data = JSON.parse(
      fs.readFileSync(filePath, 'utf-8')
    );

    let messages =
      data.messages || [];

    if (input.after_time) {

      const after =
        new Date(
          input.after_time
        ).getTime();

      messages =
        messages.filter((message: any) =>

          new Date(
            message.timestamp
          ).getTime() >= after

        );
    }

    if (input.keyword) {

      const keyword =
        input.keyword.toLowerCase();

      messages =
        messages.filter((message: any) =>

          message.text
            ?.toLowerCase()
            .includes(keyword)

        );
    }

    return {

      status: 'success',

      channel:
        data.channel,

      count:
        messages.length,

      messages
    };
  }
}