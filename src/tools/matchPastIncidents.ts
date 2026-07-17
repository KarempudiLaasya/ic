import { ToolDecorator as Tool, ExecutionContext, z } from '@nitrostack/core';
import * as fs from 'fs';
import * as path from 'path';

export class MatchPastIncidentsTool {

  @Tool({
    name: 'match_past_incidents',

    description:
      'Find historical incidents with symptoms similar to the current incident',

    inputSchema: z.object({

      service:
        z.string()
          .optional(),

      keyword:
        z.string()
          .optional()
    })
  })

  async matchPastIncidents(
    input: any,
    ctx: ExecutionContext
  ) {

    ctx.logger.info(
      'Matching past incidents',
      input
    );

    const filePath = path.join(
      process.cwd(),
      'src',
      'data',
      'incident_history.json'
    );

    const data = JSON.parse(
      fs.readFileSync(filePath, 'utf-8')
    );

    const incidents =
      data.incidents || [];

    const scoredIncidents =
      incidents.map((incident: any) => {

        let score = 0;

        const keyword =
          input.keyword
            ?.toLowerCase() || '';

        const searchableText = [

          incident.title,

          incident.root_cause,

          ...(incident.symptoms || []),

          ...(incident.tags || [])

        ]
          .join(' ')
          .toLowerCase();


        // Same service
        if (
          input.service &&
          incident.service
            ?.toLowerCase() ===
          input.service.toLowerCase()
        ) {

          score += 30;

        }


        // Matching symptom
        if (
          keyword &&
          searchableText.includes(keyword)
        ) {

          score += 50;

        }


        return {

          similarity_score:
            Math.min(score, 100),

          ...incident
        };

      });


    scoredIncidents.sort(
      (a: any, b: any) =>

        b.similarity_score -
        a.similarity_score
    );


    return {

      status:
        'success',

      similar_incidents:
        scoredIncidents
          .filter(
            (incident: any) =>
              incident.similarity_score > 0
          )
          .slice(0, 5)
    };
  }
}