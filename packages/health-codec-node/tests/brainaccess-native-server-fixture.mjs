import { brainAccessSdkDevice } from "health-codec-node/brainaccess/sdk";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { pythonPath } from "./plux-test-runtime.mjs";
export function createDevices() {
  const device = brainAccessSdkDevice(
    { eeg: [2, 1], gyroscope: true },
    {
      pythonExecutable: pythonPath,
      libraryPath: join(tmpdir(), "normal.dll"),
      bridgePath: fileURLToPath(
        new URL("./brainaccess_native_fixture.py", import.meta.url),
      ),
      source: {
        targetUserId: "fixture-owner",
        connectionId: "native-c-http",
        deviceId: "selected",
        transport: "native",
      },
      deviceName: "BA TEST 007",
      expectedSerial: 7n,
      controls: ["stream", "annotate"],
      channels: [
        { channelId: 1, label: "C3" },
        { channelId: 2, label: "C4" },
        { channelId: 65535, label: "native-extra" },
      ],
      timeoutMs: 5000,
      transitionTimeoutMs: 500,
    },
  );
  const commands = Object.fromEntries(
    ["getStatus", "getBattery", "getAnnotations", "getCoreConfig"].map(
      (name) => [name, (value) => device.api.connection()[name](value)],
    ),
  );
  commands.annotate = ({ text }) => device.api.connection().annotate(text);
  commands.pause = () => device.api.connection().pause();
  commands.resume = () => device.api.connection().resume();
  return {
    board: {
      device: { ...device, commands },
      setup: {},
      commands: Object.keys(commands),
    },
  };
}
