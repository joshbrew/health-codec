import { tmsiSagaDevice } from "health-codec-node/tmsi/saga";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pythonPath } from "./plux-test-runtime.mjs";
export function createDevices() {
  const device = tmsiSagaDevice(
    { eeg: [0], emg: [1] },
    {
      pythonExecutable: pythonPath,
      libraryPath: join(tmpdir(), "normal.dll"),
      librarySha256: "a".repeat(64),
      bridgePath: fileURLToPath(
        new URL("./tmsi_saga_fixture.py", import.meta.url),
      ),
      deviceId: 17,
      expectedSerial: 7,
      expectedDockSerial: 9,
      source: {
        targetUserId: "fixture-owner",
        connectionId: "saga-http",
        deviceId: "selected",
        transport: "native",
      },
      sampling: {
        disableAutoswitch: true,
        disableRepairLogging: true,
        disableAverageReference: true,
      },
    },
  );
  const commands = Object.fromEntries(
    ["getStatus", "getConfiguration", "getFullStatus", "getSensors"].map(
      (name) => [name, () => device.api.connection()[name]()],
    ),
  );
  return {
    board: {
      device: { ...device, commands },
      setup: {},
      commands: Object.keys(commands),
    },
  };
}
