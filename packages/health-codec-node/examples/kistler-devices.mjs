import { kistlerDatDevice } from "health-codec-node/kistler";
/** Trusted factory for the canonical demo server;client startup is empty. */
export function createDevices(context) {
  return {
    recording: {
      device: kistlerDatDevice(
        { activity: true, profile: true },
        {
          path: process.env.HEALTH_CODEC_KISTLER_FILE,
          profile: "observed-dll1-planar-f32-le",
          source: context.source("recording", "file"),
        },
      ),
      setup: {},
    },
  };
}
