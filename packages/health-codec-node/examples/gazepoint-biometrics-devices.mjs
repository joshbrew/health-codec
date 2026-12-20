import { gazepointDevice } from "health-codec/local/gazepoint";
import { openTcpPort } from "health-codec-node/ports";
/** Trusted2021-capable Control registration. No tracker selection, calibration, marker configuration or native software installation. */
export function createDevices() {
  const targetUserId = process.env.HEALTH_CODEC_GAZEPOINT_OWNER,
    deviceId = process.env.HEALTH_CODEC_GAZEPOINT_DEVICE;
  const host = process.env.HEALTH_CODEC_GAZEPOINT_HOST ?? "127.0.0.1",
    port = Number(process.env.HEALTH_CODEC_GAZEPOINT_PORT ?? 4242);
  const expectedTrackerId =
    process.env.HEALTH_CODEC_GAZEPOINT_TRACKER_ID === undefined
      ? undefined
      : Number(process.env.HEALTH_CODEC_GAZEPOINT_TRACKER_ID);
  if (
    !targetUserId ||
    !deviceId ||
    !Number.isSafeInteger(port) ||
    port < 1 ||
    port > 65535
  )
    throw Error(
      "Set the authorized Gazepoint owner/device and explicit endpoint",
    );
  return {
    body: {
      device: gazepointDevice(["gaze", "pupil", "heartRate", "eda", "events"], {
        source: {
          targetUserId,
          connectionId: "gazepoint-biometrics",
          deviceId,
          transport: "tcp",
        },
        expectedTrackerId,
        fields: [
          "PUPILMM",
          "DIAL",
          "HR_PULSE",
          "TTL",
          "BLINK",
          "PIX",
          "POG_AAC",
        ],
        openPort: () => openTcpPort({ host, port, readTimeoutMs: null }),
      }),
      setup: {},
    },
  };
}
