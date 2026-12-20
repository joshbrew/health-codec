/** Trusted host configuration. Edit the explicit allowlist for your application's authorized controls. */
import { pluxDevice } from "health-codec-node/plux";
export function createDevices(context) {
  return {
    sensor: {
      device: pluxDevice(
        { ecg: [{ port: 3, channel: 0 }], events: true },
        {
          pythonPath: process.env.PLUX_PYTHON_PATH,
          modulePath: process.env.PLUX_MODULE_PATH,
          path: process.env.PLUX_DEVICE_PATH,
          deviceClass: "MemoryDev",
          source: context.source("sensor", "native"),
          acquisition: { baseFreq: 1000, sources: [{ port: 3 }] },
          ...(process.env.PLUX_EXPECTED_UID
            ? { expected: { uid: process.env.PLUX_EXPECTED_UID } }
            : {}),
        },
      ),
      setup: {},
      commands: [
        "describe",
        "stop",
        "read",
        "start",
        "setDOut",
        "setTime",
        "addSchedule",
        "deleteSchedule",
        "stopSessionAcq",
      ],
    },
  };
}
