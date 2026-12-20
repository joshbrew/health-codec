import { viatomGatt } from "../types.js";
import { viatomBound } from "../codec.js";
import { createClassicCheckme, snapshotCheckmeClassic } from "../checkme/classic.js";
import type { ViatomCheckmeLogDownloadOptions } from "../checkme/types.js";
import { inspectProLog, snapshotProSelection, viatomCheckmeProLogName } from "./logs.js";
import type { ViatomCheckmeProNativeOptions, ViatomCheckmeProNativeConnection } from "./native-types.js";
import type { ViatomCheckmeProLogKind, ViatomCheckmeProSelection } from "./types.js";

/** Reviewed manufacturer Pro GATT UUIDs;selection/permissions remain host-owned. Same transport UUIDs do not imply interchangeable payloads. */
export const viatomCheckmeProGatt = viatomGatt.oxy;
/** Pro file/control session on the one canonical classic AA/55/CRC/03/04/05 engine.
 * INFO-only startup,explicit six-field identity pins,counter policy and manual clock.
 * No ping-first fallback,clock-before-INFO,07/08/09 measurement commands,resume,retry or live subscription is invented.
 */
export function createViatomCheckmePro(input: ViatomCheckmeProNativeOptions): ViatomCheckmeProNativeConnection {
  const { tools } = createClassicCheckme(snapshotCheckmeClassic(input, "checkme-pro-classic-v1"));
  return Object.freeze(Object.assign(tools, {
    async readLog<const K extends ViatomCheckmeProLogKind>(
      selection: ViatomCheckmeProSelection<K> & { readonly kind: K },
      options: ViatomCheckmeLogDownloadOptions = {},
    ) {
      const s = snapshotProSelection<K>(selection), p = { ...options };
      viatomBound(p.maxRecords ?? 1000000, 0, 8000000);
      const file = await tools.readFile(viatomCheckmeProLogName<K>(s), p),
        metadata = inspectProLog<K>(file.bytes, {
          profile: "checkme-pro-fixed-records-v1", selection: s,
          checksum: "preserve", maxBytes: p.maxBytes, maxRecords: p.maxRecords,
        });
      return { ...file, selection: { ...s }, metadata };
    },
  }));
}
