import { orbbecDevice } from "health-codec-node/orbbec";
import { fileURLToPath } from "node:url";
import { pythonPath } from "./plux-test-runtime.mjs";
export function createDevices() {
  const sdk =
    process.env.HEALTH_CODEC_ORBBEC_TEST_FAMILY === "v1" ? "v1" : "v2";
  return {
    camera: {
      device: orbbecDevice({
        sdk,
        pythonExecutable: pythonPath,
        bridgePath: fileURLToPath(
          new URL("./orbbec_resources_fixture.py", import.meta.url),
        ),
        ...(sdk === "v1"
          ? { binding: { path: pythonPath, sha256: "0".repeat(64) } }
          : {}),
        serial: "FIX-large-http",
        source: {
          targetUserId: "owner",
          deviceId: "camera",
          connectionId: "full-hd",
          transport: "native",
        },
        streams: [
          {
            sensorIndex: 0,
            stream: "depth",
            format: "Y16",
            width: 1920,
            height: 1080,
            fps: 30,
          },
        ],
        timeoutMs: 10000,
      }),
      setup: {},
    },
  };
}
