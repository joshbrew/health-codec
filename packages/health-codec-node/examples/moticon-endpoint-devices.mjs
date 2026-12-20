import { moticonEndpointDeviceNode } from "health-codec-node/moticon/endpoint";
/** Trusted host module for startHealthDemoWorker. These settings never come from HTTP clients. */
export function createDevices(context) {
  const localAddress = process.env.HEALTH_CODEC_MOTICON_LOCAL_ADDRESS;
  const localPort = Number(process.env.HEALTH_CODEC_MOTICON_LOCAL_PORT);
  const address = process.env.HEALTH_CODEC_MOTICON_PHONE_ADDRESS;
  return {
    insole: {
      device: moticonEndpointDeviceNode(
        { activity: true, profile: true },
        {
          profile: "opengo-guide-3.4-u16be",
          source: context.source("insole", "tcp"),
          tcp: { localAddress, localPort, remote: { address } },
        },
      ),
      setup: {},
    },
  };
}
