import { realSenseDevice } from "health-codec-node/realsense";
import { fileURLToPath } from "node:url";
import { pythonPath } from "./plux-test-runtime.mjs";
export function createDevices() {
  const devices = {
    camera: {
      device: realSenseDevice({
        source: {
          targetUserId: "owner",
          connectionId: "http",
          deviceId: "camera",
          transport: "native",
        },
        pythonExecutable: pythonPath,
        bridgePath: fileURLToPath(
          new URL("./realsense_fixture.py", import.meta.url),
        ),
        serial: "FIX-http",
        streams: [
          {
            sensorIndex: 0,
            index: 0,
            fps: 30,
            stream: "depth",
            format: "z16",
            width: 2,
            height: 2,
          },
        ],
        timeoutMs: 3000,
      }),
      setup: {},
    },
  };
  const base = {
    source: {
      targetUserId: "owner",
      connectionId: "large-http",
      deviceId: "large",
      transport: "native",
    },
    pythonExecutable: pythonPath,
    bridgePath: fileURLToPath(
      new URL("./realsense_fixture.py", import.meta.url),
    ),
    serial: "FIX-large-http",
    streams: [
      {
        sensorIndex: 0,
        index: 0,
        fps: 30,
        stream: "depth",
        format: "z16",
        width: 1920,
        height: 1080,
      },
    ],
    timeoutMs: 5000,
  };
  devices.large = { device: realSenseDevice(base), setup: {} };
  return devices;
}
