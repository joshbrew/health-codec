import { nonin7500Device } from "health-codec/local/nonin";
import { openTcpPort } from "health-codec-node/ports";
/** Trusted read-only7500SC/serial-to-TCP bridge. Configure the actual adapter/UART outside this module. */
export function createDevices() {
  const host = process.env.HEALTH_CODEC_NONIN_HOST,
    port = Number(process.env.HEALTH_CODEC_NONIN_PORT),
    targetUserId = process.env.HEALTH_CODEC_NONIN_OWNER,
    deviceId = process.env.HEALTH_CODEC_NONIN_DEVICE,
    model = process.env.HEALTH_CODEC_NONIN_MODEL;
  if (
    !host ||
    !targetUserId ||
    !deviceId ||
    !["7500", "7500FO"].includes(model) ||
    !Number.isSafeInteger(port) ||
    port < 1 ||
    port > 65535
  )
    throw Error(
      "Configure the authorized Nonin endpoint,owner,device and exact7500-family model",
    );
  return {
    monitor: {
      device: nonin7500Device(model, {
        source: {
          targetUserId,
          deviceId,
          connectionId: "nonin7500-bridge",
          transport: "tcp",
        },
        openPort: (signal) =>
          openTcpPort({ host, port, signal, readTimeoutMs: null }),
      }),
      setup: {},
    },
  };
}
