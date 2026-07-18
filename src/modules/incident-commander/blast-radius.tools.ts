import { ToolDecorator as Tool } from '@nitrostack/core';
import { z } from 'zod';
import { getDependencies, ServiceDependency } from '../../data/loader.js';

function findDownstream(
  service: string,
  deps: ServiceDependency[],
  visited = new Set<string>()
): ServiceDependency[] {
  const downstream = deps.filter(
    (d) => d.dependsOn.includes(service) && !visited.has(d.service)
  );

  const result: ServiceDependency[] = [];
  for (const d of downstream) {
    visited.add(d.service);
    result.push(d);
    result.push(...findDownstream(d.service, deps, visited));
  }
  return result;
}

export class BlastRadiusTools {
  @Tool({
    name: 'map_blast_radius',
    description:
      'Find every service downstream of the failing one, and estimate business impact (affected traffic) based on current call volume.',
    inputSchema: z.object({
      service: z.string(),
      errorRatePercent: z
        .number()
        .default(100)
        .describe('Estimated % of requests to the failing service that are erroring'),
    }),
  })
  async mapBlastRadius(input: { service: string; errorRatePercent: number }) {
    const deps = getDependencies();
    const self = deps.find((d) => d.service === input.service);
    const downstream = findDownstream(input.service, deps);

    const affectedServices = [self, ...downstream].filter(
      (s): s is ServiceDependency => Boolean(s)
    );

    const affectedRequestsPerMin = affectedServices.reduce(
      (sum, s) => sum + s.avgRequestsPerMin,
      0
    );

    const estimatedFailingRequestsPerMin = self
      ? Math.round((self.avgRequestsPerMin * input.errorRatePercent) / 100)
      : 0;

    return {
      service: input.service,
      criticality: self?.criticality ?? 'unknown',
      directAndTransitiveDownstream: downstream.map((d) => d.service),
      affectedServiceCount: affectedServices.length,
      estimatedAffectedRequestsPerMin: affectedRequestsPerMin,
      estimatedFailingRequestsPerMin,
      impactSummary:
        downstream.length > 0
          ? `${downstream.length} downstream service(s) affected: ${downstream
              .map((d) => d.service)
              .join(', ')}. ~${estimatedFailingRequestsPerMin} requests/min currently failing.`
          : `No downstream dependents. ~${estimatedFailingRequestsPerMin} requests/min currently failing.`,
    };
  }
}