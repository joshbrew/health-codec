import { cobasC311Device } from "health-codec/clinical/cobas-c311";
import { openTcpPort } from "health-codec-node/ports";
/** Trusted passive sender-side mirror of the c311 serial feed. Configure the host-owned
 * bridge's UART to match the analyzer. This example never acknowledges a direct analyzer.
 * A direct receiver requires an explicit frame acceptance/persistence policy; see COBAS-C311.md.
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
    throw Error("Configure trusted laboratory mirror host,port and owner");
  return {
    lab: {
      device: cobasC311Device({
        mode: "passive-tap",
        source: {
          targetUserId,
          connectionId: "laboratory-mirror",
          deviceId: "configured-c311",
          transport: "tcp",
        },
        openPort: (signal) =>
          openTcpPort({ host, port, signal, readTimeoutMs: null }),
      }),
      setup: {},
    },
  };
}
