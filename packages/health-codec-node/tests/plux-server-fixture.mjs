/** Host-owned fixture registry. Query parameters are supplied by the test host,never an HTTP request. */
import { pluxDevice } from "health-codec-node/plux";
import { fileURLToPath } from "node:url";
export function createDevices() {
  const q = new URL(import.meta.url).searchParams;
  return {
    sensor: {
      device: pluxDevice(
        {
          ecg: [{ port: 3, channel: 0 }],
          nirs: [
            { port: 9, channel: 0 },
            { port: 9, channel: 1 },
          ],
          events: true,
        },
        {
          pythonPath: q.get("pythonPath"),
          modulePath: fileURLToPath(
            new URL("./fixtures/plux.py", import.meta.url),
          ),
          path: "BTH00:11:22:33:44:70",
          expected: { uid: "fixture-uid" },
          timeoutMs: 3000,
          source: {
            targetUserId: "fixture-owner",
            connectionId: "plux-fixture",
            deviceId: "selected-plux",
            transport: "native",
          },
          acquisition: {
            baseFreq: 1000,
            sources: [
              { port: 3, freqDivisor: 2 },
              { port: 9, chMask: 3 },
            ],
          },
        },
      ),
      setup: {},
      commands: ["describe", "getBattery"],
    },
  };
}
