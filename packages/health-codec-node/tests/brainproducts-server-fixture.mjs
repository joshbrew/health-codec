import { brainProductsDevice } from "health-codec/local/brainproducts";
import { openTcpPort } from "health-codec-node/ports";
/** Trusted registration; remote setup cannot select a different IP,port,owner or encoding. */
export function createDevices() {
  const params = new URL(import.meta.url).searchParams,
    port = Number(params.get("port")),
    format = params.get("format") ?? "float32";
  return {
    eeg: {
      device: brainProductsDevice({
        format,
        source: {
          targetUserId: "fixture-owner",
          connectionId: "rda-worker",
          deviceId: "selected-recorder",
          transport: "tcp",
        },
        openPort: (signal) =>
          openTcpPort({ host: "127.0.0.1", port, signal, readTimeoutMs: null }),
        timeoutMs: 3000,
      }),
      setup: {},
    },
  };
}
