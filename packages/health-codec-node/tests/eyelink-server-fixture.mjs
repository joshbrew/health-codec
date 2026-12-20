import { fileURLToPath } from "node:url";
import { eyeLinkDevice } from "health-codec-node/eyelink";
import { pythonPath } from "./plux-test-runtime.mjs";
export function createDevices() {
  return {
    eyes: {
      device: eyeLinkDevice({
        source: {
          targetUserId: "owner",
          deviceId: "eyes",
          connectionId: "http-eyelink",
          transport: "native",
        },
        pythonExecutable: pythonPath,
        bridgePath: fileURLToPath(
          new URL("./eyelink_fixture.py", import.meta.url),
        ),
        address: "10.99.0.26",
        recording: "owned-link",
        timeoutMs: 3000,
      }),
      setup: {},
    },
  };
}
