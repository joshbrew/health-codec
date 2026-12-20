import { createSource } from "../../../core/index.js";
import { createOwnedFileSession } from "../../../files/owned-input.js";
import {
  HealthImportError as E,
  importInteger,
} from "../../../files/binary.js";
import { LocalDeviceError } from "../../../api/callback.js";
import { pullDevice, type PullRoute } from "../../../api/pull.js";
import { bioGraphSettings, openBioGraph } from "./reader.js";
import type {
  BioGraphConnection,
  BioGraphDeviceOptions,
  BioGraphReading,
  BioGraphMetric,
  BioGraphData,
} from "./types.js";

const claimed = new WeakSet<object>();
function settings<Input, M extends BioGraphMetric>(
  input: BioGraphDeviceOptions<Input, M>,
) {
  const o = {
    ...input,
    source: createSource(input.source),
    parser: bioGraphSettings(input.parser),
    blockRows: importInteger(input.blockRows ?? 256, 1, 4096),
  };
  if (
    ![
      "eeg",
      "emg",
      "ecg",
      "ppg",
      "eda",
      "temperature",
      "respiration",
      "heartRate",
      "hrv",
    ].includes(o.metric) ||
    (o.unit !== null &&
      (typeof o.unit !== "string" ||
        !o.unit.trim() ||
        o.unit.length > 256 ||
        o.unit.includes("\0"))) ||
    typeof o.open !== "function"
  )
    throw new E("input");
  return Object.freeze(o);
}
/** Canonical finite-file ownership: deadline/abort,one read at a time,late-open cleanup and acknowledged close. */
export function connectBioGraph<Input, M extends BioGraphMetric>(
  input: Input,
  options: BioGraphDeviceOptions<Input, M>,
  signal: AbortSignal,
): BioGraphConnection {
  const o = settings(options);
  const session = createOwnedFileSession(
    input,
    {
      timeoutMs: o.timeoutMs,
      closeTimeoutMs: o.closeTimeoutMs,
      open: async (v, life) => {
        const owned = await o.open(v, life);
        if (!owned?.input) throw new E("input");
        const resource =
          owned.input instanceof Uint8Array ||
          (typeof Blob !== "undefined" && owned.input instanceof Blob)
            ? owned.close === undefined
              ? undefined
              : owned
            : owned.input;
        if (resource) {
          if (claimed.has(resource)) throw new LocalDeviceError("busy");
          claimed.add(resource);
        }
        return owned;
      },
      initialize: async (input, life) => {
        const file = await openBioGraph(input, { ...o.parser, signal: life });
        return { file, iterator: file.rows(), exhausted: false };
      },
      finalize: async (state) => {
        await state.iterator.return(undefined);
      },
    },
    signal,
  );
  return Object.freeze({
    ready: session.ready,
    get closed() {
      return session.closed;
    },
    metadata: () => session.state().file.header,
    headerBytes: () => session.state().file.headerBytes(),
    readBytes: (offset: number, length: number) =>
      session.run((s) => s.file.readBytes(offset, length)),
    read: () =>
      session.run(async (s) => {
        if (s.exhausted) throw new LocalDeviceError("closed");
        const rows = [];
        for (let i = 0; i < o.blockRows; i++) {
          const row = await s.iterator.next();
          if (row.done) {
            s.exhausted = true;
            break;
          }
          rows.push(row.value);
        }
        return {
          source: o.source,
          header: s.file.header,
          rows: Object.freeze(rows),
          clockId: `biograph-export:${JSON.stringify([o.source.targetUserId, o.source.connectionId, o.source.deviceId])}`,
          done: s.exhausted,
        };
      }),
    close: session.close,
  });
}
export type BioGraphRoutes<M extends BioGraphMetric> = {
  readonly [K in M]: PullRoute<BioGraphConnection, BioGraphReading> & {
    select(r: BioGraphReading): BioGraphData<K>;
  };
};
/** One explicitly selected typed common getter and the original header/cells alongside it.
 * A finite cursor is shared by getters/streams;exact block multiples finish with an empty done reading.
 * .api.connection() exposes bounded original-byte reads and metadata,not hardware control.
 */
export function bioGraphDevice<Input, const M extends BioGraphMetric>(
  options: BioGraphDeviceOptions<Input, M>,
) {
  const o = settings(options);
  const routes = {
    [o.metric]: {
      read: (c: BioGraphConnection) => c.read(),
      select: (r: BioGraphReading) => ({
        metric: o.metric,
        unit: o.unit,
        sampleRateHz: r.header.sampleRateHz,
        clock: "export-relative-seconds" as const,
        clockId: r.clockId,
        rows: r.rows,
        done: r.done,
      }),
    },
  } as BioGraphRoutes<M>;
  return pullDevice<
    Input,
    BioGraphConnection,
    BioGraphReading,
    BioGraphRoutes<M>
  >({
    id: "procomp:biograph",
    transport: "file",
    connect: (input, signal) => connectBioGraph(input, o, signal),
    routes,
    isDone: (r) => r.done,
  });
}
