import { noninDevice } from "health-codec/local/nonin";
import { openTcpPort } from "health-codec-node/ports";
/** Optional server registration for an already-configured OEM III UART-to-TCP bridge.
 * Set host-owned HEALTH_CODEC_NONIN_HOST, _PORT and _OWNER; do not accept arbitrary browser-selected endpoints.
 * No scan, install, login, write or hardware configuration is performed by importing this module.
 */
export function createDevices() {
  const host = process.env.HEALTH_CODEC_NONIN_HOST,
    port = Number(process.env.HEALTH_CODEC_NONIN_PORT),
    targetUserId = process.env.HEALTH_CODEC_NONIN_OWNER;
  if (
    !host ||
    !targetUserId ||
    !Number.isSafeInteger(port) ||
    port < 1 ||
    port > 65535
  )
    throw Error("Configure the trusted Nonin bridge host, port and owner");
  return {
    pulse: {
      device: noninDevice(7, {
        source: {
          targetUserId,
          connectionId: "nonin-bridge",
          deviceId: "configured-oem3",
          transport: "tcp",
        },
        openPort: () => openTcpPort({ host, port, readTimeoutMs: null }),
      }),
      setup: {},
    },
  };
}
