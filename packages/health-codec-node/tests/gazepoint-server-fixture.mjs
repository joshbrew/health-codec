import { gazepointDevice } from "health-codec/local/gazepoint";
import { openTcpPort } from "health-codec-node/ports";
export function createDevices() {
  const port = Number(new URL(import.meta.url).searchParams.get("port"));
  return {
    eyes: {
      device: gazepointDevice(["gaze", "pupil", "events"], {
        source: {
          targetUserId: "fixture-owner",
          connectionId: "gazepoint-fixture",
          deviceId: "synthetic-gp3",
          transport: "tcp",
        },
        openPort: () =>
          openTcpPort({ host: "127.0.0.1", port, readTimeoutMs: null }),
      }),
      setup: {},
    },
  };
}
