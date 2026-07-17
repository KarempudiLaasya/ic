import { ToolDecorator as Tool, ExecutionContext, z } from '@nitrostack/core';
import * as fs from 'fs';
import * as path from 'path';

export class SearchLogsTool {

  @Tool({
    name: 'search_logs',
    description: 'Search system logs for errors related to an incident',

    inputSchema: z.object({
      service: z.string().optional(),
      keyword: z.string().optional(),
      severity: z.string().optional()
    })
  })

  async searchLogs(input: any, ctx: ExecutionContext) {

    ctx.logger.info('Searching logs', input);

    const filePath = path.join(
      process.cwd(),
      'src',
      'data',
      'logs.json'
    );

    const data = JSON.parse(
      fs.readFileSync(filePath, 'utf-8')
    );

    // Supports either an array or { logs: [...] }
    let logs = Array.isArray(data)
      ? data
      : data.logs || [];

    logs = logs.filter((log: any) => {

      const service =
        log.service || log.service_name || '';

      const severity =
        log.severity || log.level || '';

      const message =
        log.message || log.text || '';

      const serviceMatch =
        !input.service ||
        service.toLowerCase()
          .includes(input.service.toLowerCase());

      const severityMatch =
        !input.severity ||
        severity.toLowerCase() ===
        input.severity.toLowerCase();

      const keywordMatch =
        !input.keyword ||
        message.toLowerCase()
          .includes(input.keyword.toLowerCase());

      return serviceMatch &&
             severityMatch &&
             keywordMatch;
    });

    return {
      status: 'success',
      count: logs.length,
      logs
    };
  }
}