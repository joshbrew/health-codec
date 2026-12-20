import { tmsiApexDevice } from "health-codec-node/tmsi/apex";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pythonPath } from "./plux-test-runtime.mjs";
export function createDevices() {
  return Object.fromEntries(
    ["board", "impedance"].map((id) => {
      const d = tmsiApexDevice(id === "board" ? { eeg: [8] } : {}, {
        pythonExecutable: pythonPath,
        libraryPath: join(tmpdir(), "normal.dll"),
        librarySha256: "a".repeat(64),
        bridgePath: fileURLToPath(
          new URL("./tmsi_apex_fixture.py", import.meta.url),
        ),
        deviceId: 17,
        expectedSerial: 7,
        source: {
          targetUserId: "fixture-owner",
          connectionId: "apex-http",
          deviceId: id,
          transport: "native",
        },
        ...(id === "board"
          ? {
              sampling: {
                disableLiveImpedance: true,
                disableAverageReference: true,
              },
            }
          : { mode: "impedance" }),
      });
      const names = [
          "getStatus",
          "getConfiguration",
          "getPowerStatus",
          "getInterfaceStatus",
          "getClock",
          "getCardStatus",
          ...(id === "impedance" ? ["getImpedance"] : []),
        ],
        commands = Object.fromEntries(
          names.map((n) => [n, () => d.api.connection()[n]()]),
        );
      return [id, { device: { ...d, commands }, setup: {}, commands: names }];
    }),
  );
}
