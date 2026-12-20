/** Trusted host module for startHealthDemoWorker. Supply explicit existing paths and a selected device;HTTP callers cannot replace these. */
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
          // The host asserts that its physically connected port3 is ECG.
          source: context.source("sensor", "native"),
          acquisition: { baseFreq: 1000, sources: [{ port: 3 }] },
          ...(process.env.PLUX_EXPECTED_UID
            ? { expected: { uid: process.env.PLUX_EXPECTED_UID } }
            : {}),
        },
      ),
      setup: {},
      commands: ["describe", "getBattery"],
    },
  };
}
