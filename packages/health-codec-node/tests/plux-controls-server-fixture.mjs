/** Trusted fixture host enables a limited control surface;no executable/device selectors come from HTTP. */
import { fileURLToPath } from "node:url";
import { pluxDevice } from "health-codec-node/plux";
export function createDevices(context) {
  const q = new URL(import.meta.url).searchParams;
  const define = (id, path, commands) => ({
    device: pluxDevice(
      { ecg: [{ port: 3, channel: 0 }], events: true },
      {
        pythonPath: q.get("pythonPath"),
        modulePath: fileURLToPath(
          new URL("./fixtures/plux.py", import.meta.url),
        ),
        path,
        deviceClass: "MemoryDev",
        source: context.source(id, "native"),
        acquisition: { baseFreq: 250.5, sources: [{ port: 3 }] },
        expected: { uid: "fixture-uid" },
        timeoutMs: 3000,
      },
    ),
    setup: {},
    commands,
  });
  return {
    sensor: define("sensor", "BTH00:11:22:79:02:a0", [
      "describe",
      "setDOut",
      "stop",
      "read",
      "start",
      "setTime",
      "addSchedule",
      "deleteSchedule",
      "stopSessionAcq",
    ]),
    resettable: define("resettable", "BTH00:11:22:79:04:a0", [
      "describe",
      "stop",
      "read",
      "reset",
    ]),
  };
}
