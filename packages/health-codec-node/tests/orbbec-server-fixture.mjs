import { orbbecDevice } from "health-codec-node/orbbec";
import { fileURLToPath } from "node:url";
import { pythonPath } from "./plux-test-runtime.mjs";
export function createDevices() {
  const legacy = process.env.HEALTH_CODEC_ORBBEC_TEST_FAMILY === "v1";
  return {
    camera: {
      device: orbbecDevice({
        sdk: legacy ? "v1" : "v2",
        ...(legacy
          ? { binding: { path: pythonPath, sha256: "0".repeat(64) } }
          : {}),
        pythonExecutable: pythonPath,
        bridgePath: fileURLToPath(
          new URL(
            legacy ? "./orbbec_v1_fixture.py" : "./orbbec_fixture.py",
            import.meta.url,
          ),
        ),
        serial: "FIX-http",
        source: {
          targetUserId: "owner",
          deviceId: "camera",
          connectionId: "http",
          transport: "native",
        },
        streams: [
          {
            sensorIndex: 0,
            stream: "depth",
            format: "Y16",
            width: 2,
            height: 2,
            fps: 30,
          },
        ],
        metadata: [0],
        rawMetadata: true,
        timeoutMs: 3000,
      }),
      setup: {},
    },
  };
}
