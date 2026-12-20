import { defineHealthDevice, healthReady, healthReading } from '../../api/index.js';
import type { HealthOperationContext } from '../../api/types.js';
import type { createCorosClient, CorosReadArguments } from './cloud/client.js';
/** Common COROS reads retain complete native MCP content/structuredContent/isError; human-readable reports are not recast as numeric sensor arrays. */
export function corosDevice(client: ReturnType<typeof createCorosClient>) {
  return defineHealthDevice({
    id: 'coros' as const,
    transport: 'cloud',
    api: client,
    setup: () => healthReady(client),
    disconnect: () => client.close(),
    getSleep: async (input: CorosReadArguments['querySleepOverview'] = {}, ctx: HealthOperationContext) =>
      healthReading(await client.tools.querySleepOverview(input, { signal: ctx.signal })),
    getHrv: async (input: Partial<CorosReadArguments['querySleepHrv']> = {}, ctx: HealthOperationContext) =>
      healthReading(
        await client.tools.querySleepHrv(
          { startDate: '', endDate: '', days: 7, ...input },
          { signal: ctx.signal },
        ),
      ),
    getHeartRate: async (
      input: CorosReadArguments['queryAvgHeartRate'] & { kind?: 'average' | 'resting' } = {},
      ctx: HealthOperationContext,
    ) => {
      const { kind = 'average', ...query } = input;
      if (kind !== 'average' && kind !== 'resting') throw new TypeError('Unsupported heart-rate mode');
      if (kind === 'resting' && (query.startDate !== undefined || query.endDate !== undefined))
        throw new TypeError('Resting HR accepts only a recent-days query');
      return healthReading(
        await (kind === 'resting'
          ? client.tools.queryRestingHeartRate({ days: query.days }, { signal: ctx.signal })
          : client.tools.queryAvgHeartRate(query, { signal: ctx.signal })),
      );
    },
    getActivity: async (
      input: Partial<CorosReadArguments['querySportRecords']> = {},
      ctx: HealthOperationContext,
    ) =>
      healthReading(
        await client.tools.querySportRecords(
          {
            startDate: '',
            endDate: '',
            sportTypeCodes: [65535],
            minDistanceKm: 0,
            maxDistanceKm: 0,
            minDurationMinutes: 0,
            maxDurationMinutes: 0,
            maxAveragePace: '',
            locationKeyword: '',
            limit: 20,
            ...input,
          },
          { signal: ctx.signal },
        ),
      ),
    getProfile: async (_input: undefined, ctx: HealthOperationContext) =>
      healthReading(await client.tools.queryUserInfo({}, { signal: ctx.signal })),
    getDevices: async (_input: undefined, ctx: HealthOperationContext) =>
      healthReading(await client.tools.queryDevices({}, { signal: ctx.signal })),
  });
}
