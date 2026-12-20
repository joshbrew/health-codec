/** Host-selected saved session header uses the existing wire codec,not a second JSON format. */
import { readFile } from "node:fs/promises";
import { decodeHealthWire } from "health-codec/rpc/wire";
import { pluxDevice } from "health-codec-node/plux";
export async function createDevices(context) {
  // Save an explicitly selected getSessions() header with encodeHealthWire first.
  const session = decodeHealthWire(
    await readFile(process.env.PLUX_SESSION_HEADER_PATH),
  );
  return {
    stored: {
      device: pluxDevice(
        { ecg: [{ port: 3, channel: 0 }], events: true },
        {
          pythonPath: process.env.PLUX_PYTHON_PATH,
          modulePath: process.env.PLUX_MODULE_PATH,
          path: process.env.PLUX_DEVICE_PATH,
          source: context.source("stored", "native"),
          replay: { session },
          ...(process.env.PLUX_EXPECTED_UID
            ? { expected: { uid: process.env.PLUX_EXPECTED_UID } }
            : {}),
        },
      ),
      setup: {},
      commands: ["describe"],
    },
  };
}
