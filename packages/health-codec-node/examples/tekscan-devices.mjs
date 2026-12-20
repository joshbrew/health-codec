import { tekscanMovieDevice } from "health-codec-node/tekscan";
/** Trusted module for startHealthDemoWorker({moduleUrl,...}). Values are host
 * deployment configuration, never forwarded from a remote setup request. */
export function createDevices(context) {
  const path = process.env.HEALTH_CODEC_TEKSCAN_PATH,
    version = process.env.HEALTH_CODEC_TEKSCAN_VERSION,
    hardware = process.env.HEALTH_CODEC_TEKSCAN_HARDWARE,
    sensorType = process.env.HEALTH_CODEC_TEKSCAN_SENSOR_TYPE;
  return {
    foot: {
      setup: {},
      device: tekscanMovieDevice(
        { activity: true, profile: true },
        {
          path,
          source: context.source("authorized-tekscan", "file"),
          expected: { version, hardware, sensorType },
        },
      ),
    },
  };
}
