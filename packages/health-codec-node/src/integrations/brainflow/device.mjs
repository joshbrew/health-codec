import { pullDevice } from 'health-codec/api/pull';
import { createBrainFlowSession } from './session.mjs';
import { metricsList, nativeCommand, nativeReadRoute } from '../../native/device.mjs';
/** Route explicit semantic metric labels to native BrainFlow presets/rows; all original rows remain in raw. */
export function brainFlowDevice(mapping, options = {}) {
  const { preserveRaw, ...poll } = options;
  if (!mapping || typeof mapping !== 'object' || Array.isArray(mapping))
    throw new TypeError('Declare BrainFlow metric routes');
  const keys = metricsList(Object.keys(mapping)),
    selected = Object.fromEntries(
      keys.map((key) => {
        const route = mapping[key];
        if (
          !route ||
          typeof route !== 'object' ||
          !Number.isInteger(route.preset) ||
          route.preset < 0 ||
          route.preset > 2 ||
          (route.channels !== undefined &&
            (!Array.isArray(route.channels) ||
              !route.channels.length ||
              route.channels.length > 256 ||
              new Set(route.channels).size !== route.channels.length ||
              route.channels.some((c) => typeof c !== 'string' || !/^row:\d+$/.test(c))))
        )
          throw new TypeError('Invalid BrainFlow preset/channel route');
        return [key, { preset: route.preset, channels: route.channels && [...route.channels] }];
      }),
    );
  const routes = Object.fromEntries(
    keys.map((key) => [
      key,
      nativeReadRoute(preserveRaw, selected[key].preset, selected[key].channels),
    ]),
  );
  const device = pullDevice({
    ...poll,
    id: 'brainflow',
    transport: 'brainflow',
    routes,
    connect: (input) => {
      const presets = input.presets ?? [0];
      for (const route of Object.values(selected))
        if (!presets.includes(route.preset))
          throw new TypeError('Metric refers to an unselected BrainFlow preset');
      return createBrainFlowSession(input);
    },
    validate: async (session, input) => {
      const { descriptors } = await session.ready;
      for (const route of Object.values(selected)) {
        const descriptor = descriptors.find(
          (d) => d.kind === 'brainflow' && d.id === `brainflow:${route.preset}`,
        );
        if (
          !descriptor ||
          route.channels?.some((key) => !descriptor.channels.some((channel) => channel.key === key))
        )
          throw new Error('Metric refers to a missing BrainFlow descriptor/channel');
        const timing = input.processing?.timing;
        if (preserveRaw && timing && route.channels?.some(
          key => !(timing[descriptor.id] ?? timing['*'])?.channels.includes(key),
        )) throw new Error('Metric refers to a channel excluded by the native DSP policy');
      }
    },
  });
  return Object.freeze({
    ...device,
    commands: Object.freeze({
      describe: (_request, context) => nativeCommand(context, (session) => session.ready),
      insertMarker: (request, context) =>
        nativeCommand(context, (session) => session.insertMarker(request.value, request.preset)),
    }),
  });
}
