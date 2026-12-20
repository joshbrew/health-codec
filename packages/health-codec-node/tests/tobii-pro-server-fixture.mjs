import { fileURLToPath } from "node:url";
import { tobiiProDevice } from "health-codec-node/tobii-pro";
import { pythonPath } from "./plux-test-runtime.mjs";
export function createDevices() {
  return {
    eyes: {
      device: tobiiProDevice({
        source: {
          targetUserId: "owner",
          deviceId: "eyes",
          connectionId: "http-tobii",
          transport: "native",
        },
        pythonExecutable: pythonPath,
        bridgePath: fileURLToPath(
          new URL("./tobii_pro_fixture.py", import.meta.url),
        ),
        address: "tet-tcp://fixture/http",
        serial: "FIX-http",
        streams: ["gaze", "eyeImages", "externalSignal", "userPosition"],
        timeoutMs: 3000,
      }),
      setup: {},
    },
  };
}
