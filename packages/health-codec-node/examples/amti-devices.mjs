import { amtiBsfDevice } from "health-codec-node/amti";
/** Run with the existing demo server. Only trusted host configuration supplies
 * the recording;the client starts with {} and cannot select another path. */
export function createDevices(context) {
  return {
    recording: {
      device: amtiBsfDevice(
        { activity: true, profile: true },
        {
          path: process.env.HEALTH_CODEC_AMTI_FILE,
          profile: "bsf105-968-948-le",
          source: context.source("recording", "file"),
        },
      ),
      setup: {},
    },
  };
}
