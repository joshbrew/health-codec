import { KistlerError } from "health-codec/files/kistler";
import {
  openReadOnlyFileWorker,
  freezeFileStructure,
} from "../../transports/files/file-worker.mjs";
import { snapshotKistlerFile } from "./options.mjs";
/** Lazy readonly FD/parser worker. Registration never opens a file. */
export async function openKistlerDatFile(input) {
  const fixed = snapshotKistlerFile(input);
  return openPinnedKistlerFile(fixed, fixed.signal);
}
export async function openPinnedKistlerFile(fixed, signal) {
  const owner = await openReadOnlyFileWorker({
    url: new URL("./worker.mjs", import.meta.url),
    workerData: { path: fixed.path, options: fixed.options },
    signal,
    Error: KistlerError,
    codes: [
      "input",
      "format",
      "capacity",
      "truncated",
      "unsupported",
      "aborted",
      "deadline",
      "closed",
      "busy",
      "transport",
    ],
    requestTimeoutMs: fixed.requestTimeoutMs,
    closeTimeoutMs: fixed.closeTimeoutMs,
    prepareHeader: (h) => {
      if (h?.profile !== "observed-dll1-planar-f32-le")
        throw new KistlerError("format");
      return freezeFileStructure(h);
    },
    decode: (v, header) =>
      Object.freeze({
        ...freezeFileStructure(v),
        source: fixed.options.source,
        header,
      }),
  });
  return Object.freeze({
    source: fixed.options.source,
    get closed() {
      return owner.closed;
    },
    metadata() {
      if (owner.closed) throw new KistlerError("closed");
      return owner.metadata();
    },
    read: owner.read,
    stats: owner.stats,
    async close() {
      const r = await owner.close();
      return Object.freeze({ ...r, fileClosed: !r.forced });
    },
  });
}
