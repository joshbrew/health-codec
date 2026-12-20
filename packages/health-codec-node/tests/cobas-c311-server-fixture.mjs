import { cobasC311Device } from "health-codec/clinical/cobas-c311";
import { openTcpPort } from "health-codec-node/ports";
/** Trusted synthetic receiver registration. No remote endpoint/mode/owner/ACK-policy overrides. */
export function createDevices() {
  const port = Number(new URL(import.meta.url).searchParams.get("port"));
  return {
    lab: {
      device: cobasC311Device({
        mode: "receiver",
        source: {
          targetUserId: "fixture-owner",
          connectionId: "synthetic-c311",
          deviceId: "configured-c311",
          transport: "tcp",
        },
        openPort: (signal) =>
          openTcpPort({ host: "127.0.0.1", port, signal, readTimeoutMs: null }),
        // Synthetic memory acceptance only. A deployment supplies its own durable policy.
        acceptFrame: () => true,
      }),
      setup: {},
    },
  };
}
