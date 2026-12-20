import { atellicaDevice } from "health-codec/clinical/atellica";
import { openTcpPort } from "health-codec-node/ports";
/** Trusted passive middleware mirror/capture endpoint, not a direct analyzer connection.
 * Configure HEALTH_CODEC_LAB_HOST,_PORT,_OWNER in the server environment.
 * A directly connected analyzer requires receiver mode and an explicit frame acceptance/persistence policy;see ATELLICA.md.
 */
export function createDevices() {
  const host = process.env.HEALTH_CODEC_LAB_HOST,
    port = Number(process.env.HEALTH_CODEC_LAB_PORT),
    targetUserId = process.env.HEALTH_CODEC_LAB_OWNER;
  if (
    !host ||
    !targetUserId ||
    !Number.isSafeInteger(port) ||
    port < 1 ||
    port > 65535
  )
    throw Error("Configure the trusted laboratory mirror host,port and owner");
  return {
    lab: {
      device: atellicaDevice({
        mode: "passive-tap",
        source: {
          targetUserId,
          connectionId: "laboratory-mirror",
          deviceId: "configured-atellica",
          transport: "tcp",
        },
        openPort: (signal) =>
          openTcpPort({ host, port, signal, readTimeoutMs: null }),
      }),
      setup: {},
    },
  };
}
