import { intellivueUdpDevice } from "health-codec-node/intellivue";
import { offer } from "./intellivue-control.mjs";
export function createDevices(context) {
  const port = Number(new URL(import.meta.url).searchParams.get("port"));
  return {
    monitor: {
      setup: {},
      device: intellivueUdpDevice(
        {
          heartRate: { kind: "numeric", physioIds: [0x4182] },
          profile: true,
          activity: true,
        },
        {
          mode: "active-read-only",
          source: context.source("monitor", "intellivue-udp"),
          association: offer,
          polls: [
            { kind: "single", objectType: "numerics", attributeGroup: 0x0803 },
          ],
          resultClock: { kind: "client-monotonic" },
          closeTimeoutMs:Number(new URL(import.meta.url).searchParams.get('closeMs')??2000),
          udp: {
            localAddress: "127.0.0.1",
            localPort: 0,
            remote: { address: "127.0.0.1", port },
          },
        },
      ),
    },
  };
}
