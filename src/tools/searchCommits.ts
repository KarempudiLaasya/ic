import { ToolDecorator as Tool, ExecutionContext, z } from '@nitrostack/core';
import * as fs from 'fs';
import * as path from 'path';

export class SearchCommitsTool {

  @Tool({
    name: 'search_commits',

    description:
      'Search GitHub commits for code and configuration changes related to an incident',

    inputSchema: z.object({

      commit_shas:
        z.array(z.string())
          .optional(),

      keyword:
        z.string()
          .optional()
    })
  })

  async searchCommits(
    input: any,
    ctx: ExecutionContext
  ) {

    ctx.logger.info(
      'Searching commits',
      input
    );

    const filePath = path.join(
      process.cwd(),
      'src',
      'data',
      'github_commits.json'
    );

    const data = JSON.parse(
      fs.readFileSync(filePath, 'utf-8')
    );

    let commits =
      data.commits || [];

    if (
      input.commit_shas &&
      input.commit_shas.length > 0
    ) {

      commits =
        commits.filter((commit: any) =>

          input.commit_shas
            .includes(commit.sha)

        );
    }

    if (input.keyword) {

      const keyword =
        input.keyword.toLowerCase();

      commits =
        commits.filter((commit: any) => {

          const text = [

            commit.message,

            commit.diff_summary,

            ...(commit.files_changed || [])

          ]
            .join(' ')
            .toLowerCase();

          return text.includes(keyword);
        });
    }

    return {

      status: 'success',

      repository:
        data.repository,

      count:
        commits.length,

      commits
    };
  }
}