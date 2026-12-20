import { moxyDevice } from "health-codec/local/moxy";
import { openTcpPort } from "health-codec-node/ports";
/** Host-approved loopback fixture only; HTTP callers cannot replace this address/owner. */
export function createDevices(context) {
  const port = Number(new URL(import.meta.url).searchParams.get("port"));
  return {
    muscle: {
      setup: {},
      device: moxyDevice(1, {
        source: {
          targetUserId: context.targetUserId,
          connectionId: "synthetic-moxy-tcp",
          deviceId: "host-configured-converter",
          transport: "tcp",
        },
        openPort: () =>
          openTcpPort({ host: "127.0.0.1", port, readTimeoutMs: null }),
      }),
    },
  };
}
