import { neonDevice } from "health-codec/local/neon";
import { createNeonNodeStreamFactory } from "health-codec-node/neon";
/** Trusted synthetic Companion origin;remote setup cannot choose host,phone,transport or owner. */
export function createDevices() {
  const origin = new URL(import.meta.url).searchParams.get("origin");
  return {
    eyes: {
      device: neonDevice(
        { video: "world" },
        {
          origin,
          expectedDeviceId: "synthetic-phone",
          source: {
            targetUserId: "fixture-owner",
            deviceId: "synthetic-phone",
            connectionId: "synthetic-h264-world",
            transport: "neon-network",
          },
          openStream: createNeonNodeStreamFactory({ host: "127.0.0.1" }),
          batchPackets: 1,
        },
      ),
      setup: {},
    },
  };
}
