import { viatomGatt, ViatomError } from "../types.js";
import {
  createClassicCheckme,
  snapshotCheckmeClassic,
} from "../checkme/classic.js";
import { openViatomCheckmeLeLog } from "./logs.js";
import type {
  ViatomCheckmeLeNativeOptions,
  ViatomCheckmeLeNativeConnection,
  ViatomCheckmeLeDownloadOptions,
} from "./native-types.js";
import type { ViatomCheckmeLeLogKind } from "./types.js";
import type { ViatomCheckmeLogDownloadOptions } from "../checkme/types.js";
const names = {
  ecg: "ecg.dat",
  oximetry: "oxi.dat",
  "daily-check": "2dlc.dat",
  temperature: "temp.dat",
} as const;
export const viatomCheckmeLeGatt = viatomGatt.oxy;
/** Explicit known list filename;does not infer recording names from civil dates. */
export function viatomCheckmeLeLogName(kind: ViatomCheckmeLeLogKind): string {
  if (!Object.hasOwn(names, kind)) throw new ViatomError("input");
  return names[kind];
}
export const snapshotCheckmeLeNative = (
  input: ViatomCheckmeLeNativeOptions,
): ViatomCheckmeLeNativeOptions =>
  snapshotCheckmeClassic(input, "checkme-le-classic-v1");
/** Selected pinned Checkme LE session. Shared classic lifecycle;LE file schemas stay in this folder. */
export function createViatomCheckmeLe(
  input: ViatomCheckmeLeNativeOptions,
): ViatomCheckmeLeNativeConnection {
  const { tools } = createClassicCheckme(snapshotCheckmeLeNative(input));
  return Object.freeze(
    Object.assign(tools, {
      async readLog<K extends ViatomCheckmeLeLogKind>(
        kind: K,
        options?: ViatomCheckmeLogDownloadOptions,
      ) {
        const file = await tools.readFile(
            viatomCheckmeLeLogName(kind),
            options,
          ),
          r = openViatomCheckmeLeLog(file.bytes, {
            profile: "checkme-le-fixed-records-v1",
            kind,
            checksum: "preserve",
            maxBytes: options?.maxBytes,
            maxRecords: options?.maxRecords,
          });
        try {
          return { ...file, kind, metadata: r.metadata() };
        } finally {
          r.close();
        }
      },
    }),
  );
}
