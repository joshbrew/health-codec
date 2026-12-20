import { nonin7500Device } from "health-codec/local/nonin";
import { openTcpPort } from "health-codec-node/ports";
export function createDevices() {
  const params = new URL(import.meta.url).searchParams,
    port = Number(params.get("port")),
    model = params.get("model");
  return {
    monitor: {
      device: nonin7500Device(model, {
        source: {
          targetUserId: "fixture-owner",
          connectionId: "nonin7500-fixture",
          deviceId: "configured-" + model,
          transport: "tcp",
        },
        openPort: (signal) =>
          openTcpPort({ host: "127.0.0.1", port, readTimeoutMs: null, signal }),
      }),
      setup: {},
    },
  };
}
