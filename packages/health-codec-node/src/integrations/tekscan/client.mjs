import { TekscanError } from "health-codec/files/tekscan";
import { snapshotTekscanFile } from "./options.mjs";
import { openReadOnlyFileWorker } from "../../transports/files/file-worker.mjs";
/** One lazy owned readonly file worker using the shared deadline/exit owner. */
export async function openTekscanMovieFile(input) {
  const fixed = snapshotTekscanFile(input);
  return openPinnedTekscanFile(fixed, fixed.signal);
}
export async function openPinnedTekscanFile(fixed, signal) {
  const owner = await openReadOnlyFileWorker({
    url: new URL("./worker.mjs", import.meta.url),
    workerData: { path: fixed.path, options: fixed.options },
    signal,
    Error: TekscanError,
    codes: [
      "input",
      "format",
      "capacity",
      "closed",
      "aborted",
      "deadline",
      "transport",
      "busy",
    ],
    requestTimeoutMs: fixed.requestTimeoutMs,
    closeTimeoutMs: fixed.closeTimeoutMs,
    decode: (v, header) => {
      const f = v.frame;
      Object.freeze(f.cells);
      Object.freeze(f.shape);
      Object.freeze(f.rawRows);
      Object.freeze(f.headerFields);
      Object.freeze(f);
      return { source: fixed.options.source, header, frame: f, done: v.done };
    },
  });
  return Object.freeze({
    source: fixed.options.source,
    get closed() {
      return owner.closed;
    },
    metadata: owner.metadata,
    async read() {
      return owner.read();
    },
    stats: () => {
      const { readRequests, ...rest } = owner.stats();
      return Object.freeze({ frameReadRequests: readRequests, ...rest });
    },
    close: owner.close,
  });
}
