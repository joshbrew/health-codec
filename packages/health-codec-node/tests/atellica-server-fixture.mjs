import { atellicaDevice } from "health-codec/clinical/atellica";
import { openTcpPort } from "health-codec-node/ports";
/** Trusted test registration. Remote setup cannot change mode,acceptance policy,owner or destination. */
export function createDevices() {
  const port = Number(new URL(import.meta.url).searchParams.get("port"));
  return {
    lab: {
      device: atellicaDevice({
        mode: "receiver",
        source: {
          targetUserId: "fixture-owner",
          connectionId: "astm-synthetic",
          deviceId: "configured-atellica",
          transport: "tcp",
        },
        openPort: (signal) =>
          openTcpPort({ host: "127.0.0.1", port, signal, readTimeoutMs: null }),
        // Synthetic in-memory transport acceptance;no durable/clinical acceptance claim.
        acceptFrame: () => true,
      }),
      setup: {},
    },
  };
}
