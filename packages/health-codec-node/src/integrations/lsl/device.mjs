import { pullDevice } from 'health-codec/api/pull';
import { createLslSession } from './session.mjs';
import { metricsList, nativeCommand, nativeReadRoute } from '../../native/device.mjs';
/** One explicitly selected LSL inlet; metric labels are host-declared, never guessed from stream names or units. */
export function lslDevice(metrics, options = {}) {
  const { preserveRaw, ...poll } = options;
  const route = nativeReadRoute(preserveRaw);
  const keys = metricsList(metrics),
    routes = Object.fromEntries(
      keys.map((key) => [key, route]),
    );
  const device = pullDevice({
    ...poll,
    id: 'lsl-inlet',
    transport: 'lsl',
    routes,
    connect: (input) => createLslSession(input),
    validate: async (session) => {
      const { descriptors } = await session.ready;
      if (descriptors.length !== 1 || descriptors[0].kind !== 'lsl')
        throw new Error('LSL descriptor mismatch');
    },
  });
  return Object.freeze({
    ...device,
    commands: Object.freeze({
      describe: (_request, context) => nativeCommand(context, (session) => session.ready),
      clockCorrection: (_request, context) => nativeCommand(context, (session) => session.clockCorrection()),
    }),
  });
}
