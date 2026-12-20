import { bioGraphFileDevice } from "health-codec-node/procomp/biograph";
/** Trusted host module;grant context supplies identity,not network setup fields. Use an explicitly selected channel/unit/layout. */
export function createDevices(context) {
  return {
    channel: {
      setup: {},
      device: bioGraphFileDevice({
        path: process.env.HEALTH_CODEC_BIOGRAPH_FILE,
        source: context.source("channel", "file"),
        metric: "ppg",
        unit: null,
        parser: { mode: "channel" },
      }),
      // Optional business logic: onReading: async (reading, context) => { await yourStore.append(context.targetUserId, reading); }
    },
  };
}
