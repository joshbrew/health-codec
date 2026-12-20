import { gazepointDevice } from "health-codec/local/gazepoint";
import { openTcpPort } from "health-codec-node/ports";
/** Trusted registration. Install/start Gazepoint Control yourself; this module installs or discovers nothing.
 * Host must bind the explicit tracker and current consenting participant. USER tags/serial metadata do not authorize a person.
 */
export function createDevices() {
  const host = process.env.HEALTH_CODEC_GAZEPOINT_HOST ?? "127.0.0.1",
    port = Number(process.env.HEALTH_CODEC_GAZEPOINT_PORT ?? 4242),
    targetUserId = process.env.HEALTH_CODEC_GAZEPOINT_OWNER,
    deviceId = process.env.HEALTH_CODEC_GAZEPOINT_DEVICE;
  if (
    !targetUserId ||
    !deviceId ||
    !Number.isSafeInteger(port) ||
    port < 1 ||
    port > 65535
  )
    throw Error("Set the trusted Gazepoint owner, tracker and TCP endpoint");
  return {
    eyes: {
      device: gazepointDevice(["gaze", "pupil", "events"], {
        source: {
          targetUserId,
          connectionId: "gazepoint-control",
          deviceId,
          transport: "tcp",
        },
        openPort: () => openTcpPort({ host, port, readTimeoutMs: null }),
      }),
      setup: {},
    },
  };
}
