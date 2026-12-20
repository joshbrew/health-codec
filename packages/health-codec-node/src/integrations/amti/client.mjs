import { AmtiError } from "health-codec/files/amti";
import {
  openReadOnlyFileWorker,
  freezeFileStructure,
} from "../../transports/files/file-worker.mjs";
import { snapshotAmtiFile } from "./options.mjs";
/** Lazy readonly FD/parser worker. Registration never opens a file. */
export async function openAmtiBsfFile(input) {
  const fixed = snapshotAmtiFile(input);
  return openPinnedAmtiFile(fixed, fixed.signal);
}
export async function openPinnedAmtiFile(fixed, signal) {
  const owner = await openReadOnlyFileWorker({
    url: new URL("./worker.mjs", import.meta.url),
    workerData: { path: fixed.path, options: fixed.options },
    signal,
    Error: AmtiError,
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
      if (h?.profile !== "bsf105-968-948-le" || h.version !== 105)
        throw new AmtiError("format");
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
      if (owner.closed) throw new AmtiError("closed");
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
