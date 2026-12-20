import { dsiSdkDevice } from "health-codec-node/dsi/sdk";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { pythonPath } from "./plux-test-runtime.mjs";
export function createDevices() {
  const d = dsiSdkDevice(
    { eeg: [0], emg: [1] },
    {
      pythonExecutable: pythonPath,
      libraryPath: join(tmpdir(), "normal.dll"),
      librarySha256: "a".repeat(64),
      expectedApiVersion: "1.13.1",
      bridgePath: fileURLToPath(
        new URL("./dsi_sdk_acquisition_fixture.py", import.meta.url),
      ),
      source: {
        targetUserId: "fixture-owner",
        connectionId: "dsi-direct",
        deviceId: "board7",
        transport: "serial",
      },
      port: "COM_TEST",
      expectedSerial: 7,
      expectedSampleRateHz: 300,
      expectedFilterMode: 2,
      montage: "C3-A2,EMG,TRG",
      reference: "A2",
      autoswap: false,
      signalBufferSeconds: 1,
      impedanceBufferSeconds: 1,
      queueSamples: 16,
      batchSamples: 2,
      timeoutMs: 3000,
      closeTimeoutMs: 1000,
    },
  );
  return {
    board: {
      device: {
        ...d,
        commands: { getStatus: () => d.api.connection().getStatus() },
      },
      setup: {},
      commands: ["getStatus"],
    },
  };
}
