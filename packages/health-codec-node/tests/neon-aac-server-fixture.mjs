import { neonDevice } from "health-codec/local/neon";
import { createNeonNodeStreamFactory } from "health-codec-node/neon";
/** Trusted explicit synthetic Companion;remote callers cannot select owner,phone,host or transport. */
export function createDevices() {
  const origin = new URL(import.meta.url).searchParams.get("origin");
  return {
    microphone: {
      device: neonDevice(
        { audio: "audio" },
        {
          origin,
          expectedDeviceId: "synthetic-phone",
          source: {
            targetUserId: "fixture-owner",
            deviceId: "synthetic-phone",
            connectionId: "synthetic-aac-audio",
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
