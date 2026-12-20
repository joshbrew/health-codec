import { intersonOpenIgtLinkDevice } from "health-codec-node/interson";
/** Trusted worker registry. Endpoint settings come from this host,never remote setup input. */
export function createDevices() {
  return {
    scan: {
      setup: {},
      device: intersonOpenIgtLinkDevice({
        host: process.env.HEALTH_CODEC_INTERSON_HOST,
        port: Number(process.env.HEALTH_CODEC_INTERSON_PORT),
        deviceName: process.env.HEALTH_CODEC_INTERSON_IMAGE,
        format: process.env.HEALTH_CODEC_INTERSON_FORMAT,
      }),
    },
  };
}
