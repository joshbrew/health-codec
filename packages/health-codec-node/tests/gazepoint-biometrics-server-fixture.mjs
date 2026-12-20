import { gazepointDevice } from "health-codec/local/gazepoint";
import { openTcpPort } from "health-codec-node/ports";
export function createDevices() {
  const port = Number(new URL(import.meta.url).searchParams.get("port"));
  return {
    body: {
      device: gazepointDevice(["heartRate", "eda", "pupil", "events"], {
        source: {
          targetUserId: "fixture-owner",
          connectionId: "gazepoint-biometrics-fixture",
          deviceId: "synthetic-gpb",
          transport: "tcp",
        },
        expectedTrackerId: 1,
        fields: [
          "PUPILMM",
          "DIAL",
          "HR_PULSE",
          "TTL",
          "BLINK",
          "PIX",
          "POG_AAC",
        ],
        openPort: () =>
          openTcpPort({ host: "127.0.0.1", port, readTimeoutMs: null }),
      }),
      setup: {},
    },
  };
}
