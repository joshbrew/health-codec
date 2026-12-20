import { viatomGatt, ViatomError } from "../types.js";
import {
  createClassicCheckme,
  snapshotCheckmeClassic,
} from "../checkme/classic.js";
import { decodeViatomCheckmePodLive } from "./codec.js";
import { openViatomCheckmePodLog } from "./logs.js";
import type { ViatomCheckmeLogDownloadOptions } from "../checkme/types.js";
import type { ViatomCheckmeLeDownloadOptions } from "../checkme-le/native-types.js";
import type {
  ViatomCheckmePodOptions,
  ViatomCheckmePodConnection,
} from "./types.js";
export const viatomCheckmePodGatt = viatomGatt.oxy;
/** Original pinned Pod demand session. Only reviewed0x20 query and classic file/clock controls;no automatic native start/stop/poll. */
export function createViatomCheckmePod(
  input: ViatomCheckmePodOptions,
): ViatomCheckmePodConnection {
  const driver = createClassicCheckme(
      snapshotCheckmeClassic(input, "checkme-pod-classic-v1"),
    ),
    { tools } = driver;
  let index = 0;
  return Object.freeze(
    Object.assign(tools, {
      async read() {
        const raw = await driver.poll();
        try {
          return {
            kind: "checkme-pod-live" as const,
            source: tools.metadata().source,
            index: index++,
            receivedTimeMs: raw.receivedTimeMs!,
            raw,
            data: decodeViatomCheckmePodLive(raw.payload, {
              profile: "checkme-pod-param20-i16-v1",
            }),
          };
        } catch (e) {
          await tools.close();
          throw e instanceof ViatomError ? e : new ViatomError("format");
        }
      },
      async readLog(options?: ViatomCheckmeLogDownloadOptions) {
        const file = await tools.readFile("oxi_T.dat", options),
          r = openViatomCheckmePodLog(file.bytes, {
            profile: "checkme-pod-oxit17-v1",
            checksum: "preserve",
            maxBytes: options?.maxBytes,
            maxRecords: options?.maxRecords,
          });
        try {
          return { ...file, metadata: r.metadata() };
        } finally {
          r.close();
        }
      },
    }),
  );
}
