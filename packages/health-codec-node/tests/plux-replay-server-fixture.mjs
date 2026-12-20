/** Header path/interpreter are test-host configuration,not caller-controlled HTTP fields. */
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { decodeHealthWire } from "health-codec/rpc/wire";
import { pluxDevice } from "health-codec-node/plux";
export async function createDevices(context) {
  const q = new URL(import.meta.url).searchParams;
  const session = decodeHealthWire(await readFile(q.get("headerPath")));
  return {
    stored: {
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
          path: "BTH00:11:22:78:00:80",
          expected: { uid: "fixture-uid" },
          maxBufferedFrames: 3,
          timeoutMs: 3000,
          source: context.source("stored", "native"),
          replay: { session },
        },
      ),
      setup: {},
      commands: ["describe"],
    },
  };
}
