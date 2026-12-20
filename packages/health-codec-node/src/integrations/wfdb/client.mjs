import { Worker } from "node:worker_threads";
import { isAbsolute } from "node:path";
import {
  WfdbError,
  wfdbLimits,
  wfdbDevice as define,
} from "health-codec/files/wfdb";
const validPath = (p) =>
  typeof p === "string" &&
  isAbsolute(p) &&
  p.length <= 4096 &&
  !p.includes("\0");
/** One owned file worker, explicit logical→absolute file map and no backend imports/downloads. */
export async function openWfdbFiles(input) {
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw new WfdbError("input");
  const options = wfdbLimits(input),
    signal = input.signal;
  let paths = 0;
  const normalize = (r, child = false) => {
    if (
      !r ||
      typeof r !== "object" ||
      !validPath(r.headerPath) ||
      (r.frames !== undefined &&
        (typeof r.frames !== "bigint" || r.frames < 0n))
    )
      throw new WfdbError("input");
    if (++paths > 16384) throw new WfdbError("bounds");
    const files = {};
    if (r.signalFiles !== undefined) {
      if (
        !r.signalFiles ||
        typeof r.signalFiles !== "object" ||
        Array.isArray(r.signalFiles)
      )
        throw new WfdbError("input");
      for (const [name, path] of Object.entries(r.signalFiles)) {
        if (!name.length || name.length > 1024 || !validPath(path))
          throw new WfdbError("input");
        if (++paths > 16384) throw new WfdbError("bounds");
        Object.defineProperty(files, name, { value: path, enumerable: true });
      }
    }
    const segments = {};
    if (r.segments !== undefined) {
      if (
        child ||
        !r.segments ||
        typeof r.segments !== "object" ||
        Array.isArray(r.segments)
      )
        throw new WfdbError("input");
      for (const [name, value] of Object.entries(r.segments)) {
        if (!/^[A-Za-z0-9_-]+$/.test(name)) throw new WfdbError("input");
        Object.defineProperty(segments, name, {
          value: normalize(value, true),
          enumerable: true,
        });
      }
    }
    return {
      headerPath: r.headerPath,
      signalFiles: files,
      segments,
      frames: r.frames,
    };
  };
  if (
    input.flac !== undefined &&
    (!input.flac ||
      typeof input.flac !== "object" ||
      !validPath(input.flac.pythonPath))
  )
    throw new WfdbError("input");
  const maxFlacMetadata = input.flac?.maxMetadataBytes ?? 1048576;
  if (
    !Number.isSafeInteger(maxFlacMetadata) ||
    maxFlacMetadata < 42 ||
    maxFlacMetadata > 16777216
  )
    throw new WfdbError("input");
  const flacConfig = input.flac
    ? Object.freeze({
        pythonPath: input.flac.pythonPath,
        maxMetadataBytes: maxFlacMetadata,
      })
    : undefined;
  const record = normalize(input),
    annotations = {};
  if (input.annotations !== undefined) {
    if (
      !input.annotations ||
      typeof input.annotations !== "object" ||
      Array.isArray(input.annotations)
    )
      throw new WfdbError("input");
    for (const [name, binding] of Object.entries(input.annotations)) {
      const path = typeof binding === "string" ? binding : binding?.path,
        format = typeof binding === "string" ? "wfdb" : binding?.format;
      const clockId =
          typeof binding === "string" ? undefined : binding?.clockId,
        sampleRateHz =
          typeof binding === "string" ? undefined : binding?.sampleRateHz;
      if (
        (clockId !== undefined &&
          (typeof clockId !== "string" ||
            !clockId.length ||
            clockId.length > 256 ||
            /[\x00-\x1f\x7f]/.test(clockId))) ||
        (sampleRateHz !== undefined &&
          (!Number.isFinite(sampleRateHz) || sampleRateHz <= 0))
      )
        throw new WfdbError("input");
      if (
        !/^[A-Za-z0-9_-]{1,64}$/.test(name) ||
        !validPath(path) ||
        !["wfdb", "aha-distribution", "aha-wfdb"].includes(format) ||
        ++paths > 16384
      )
        throw new WfdbError("input");
      Object.defineProperty(annotations, name, {
        value: { path, format, clockId, sampleRateHz },
        enumerable: true,
      });
    }
  }
  if (signal?.aborted) throw new WfdbError("aborted");
  const selectedFiles = new Set();
  function collect(r) {
    for (const p of Object.values(r.signalFiles)) selectedFiles.add(p);
    for (const q of Object.values(r.segments)) collect(q);
  }
  collect(record);
  if (
    flacConfig &&
    Buffer.byteLength(JSON.stringify([...selectedFiles])) > 1000000
  )
    throw new WfdbError("bounds");
  const decoderAbort = new AbortController();
  let decoderPromise;
  const worker = new Worker(new URL("./worker.mjs", import.meta.url), {
    workerData: { record, annotations, options, flac: !!flacConfig },
    resourceLimits: { maxOldGenerationSizeMb: 256 },
  });
  let closed = false,
    pending,
    opening = true,
    closing,
    resolveReady,
    rejectReady,
    id = 0;
  const ready = new Promise((resolve, reject) => {
    resolveReady = resolve;
    rejectReady = reject;
  });
  const stop = (code) => {
    if (closed) return closing;
    closed = true;
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
    rejectReady(new WfdbError(code));
    if (pending) {
      clearTimeout(pending.timer);
      pending.signal?.removeEventListener("abort", pending.abort);
      pending.reject(new WfdbError(code));
      pending = undefined;
    }
    decoderAbort.abort();
    return (closing = Promise.allSettled([
      worker.terminate(),
      decoderPromise?.then((d) => d.close()),
    ]).then(() => {}));
  };
  const abort = () => void stop("aborted"),
    timer = setTimeout(() => void stop("timeout"), options.timeoutMs);
  signal?.addEventListener("abort", abort, { once: true });
  worker.on("error", () => void stop("io"));
  worker.on("exit", () => {
    if (!closed) void stop("io");
  });
  const codes = new Set([
    "input",
    "format",
    "bounds",
    "unsupported",
    "truncated",
    "missing",
    "ambiguous",
    "seek",
    "checksum",
    "busy",
    "closed",
    "aborted",
    "timeout",
    "io",
  ]);
  const freeze = (v) => {
    if (
      v &&
      typeof v === "object" &&
      !ArrayBuffer.isView(v) &&
      !Object.isFrozen(v)
    ) {
      for (const q of Object.values(v)) freeze(q);
      Object.freeze(v);
    }
    return v;
  };
  worker.on("message", (m) => {
    if (closed) return;
    if (m.type === "flac") {
      (async () => {
        try {
          if (
            !flacConfig ||
            !selectedFiles.has(m.path) ||
            !["open", "read"].includes(m.method)
          )
            throw new WfdbError("input");
          decoderPromise ??= import("./flac-process.mjs").then(
            ({ openFlacProcess }) =>
              openFlacProcess(
                flacConfig,
                [...selectedFiles],
                options,
                decoderAbort.signal,
              ),
          );
          const decoder = await decoderPromise,
            result = await decoder.request(m.method, m.path, m.data);
          if (!closed)
            worker.postMessage({ type: "flac-reply", id: m.id, ...result }, [
              result.bytes.buffer,
            ]);
        } catch (e) {
          if (!closed)
            worker.postMessage({
              type: "flac-reply",
              id: m.id,
              code: e instanceof WfdbError ? e.code : "io",
            });
        }
      })();
      return;
    }
    if (m.type === "ready" && opening) {
      opening = false;
      clearTimeout(timer);
      resolveReady(freeze(m.manifest));
    } else if (m.type === "failed")
      void stop(codes.has(m.code) ? m.code : "io");
    else if (m.type === "reply" && pending?.id === m.id) {
      const p = pending;
      pending = undefined;
      clearTimeout(p.timer);
      p.signal?.removeEventListener("abort", p.abort);
      if (m.code) p.reject(new WfdbError(codes.has(m.code) ? m.code : "io"));
      else {
        if (p.method === "signals")
          m.value.parts = m.value.parts.map((part) => {
            if (part.kind !== "signals") return part;
            const header =
              part.segmentIndex === null
                ? manifest.header
                : manifest.segments.find(
                    (v) => v.segment.index === part.segmentIndex,
                  )?.header;
            if (!header) {
              p.reject(new WfdbError("io"));
              return part;
            }
            return {
              ...part,
              header,
              channels: part.channels.map((c) => {
                const { signalIndex, ...rest } = c;
                return { ...rest, signal: header.signals[signalIndex] };
              }),
            };
          });
        p.resolve(m.value);
      }
    }
  });
  let manifest;
  try {
    manifest = await ready;
  } catch (e) {
    await closing;
    throw e;
  }
  const request = (method, data, external) => {
    if (closed) return Promise.reject(new WfdbError("closed"));
    if (pending) return Promise.reject(new WfdbError("busy"));
    if (external?.aborted) {
      void stop("aborted");
      return Promise.reject(new WfdbError("aborted"));
    }
    return new Promise((resolve, reject) => {
      const n = ++id,
        timer = setTimeout(() => void stop("timeout"), options.timeoutMs),
        abort = () => void stop("aborted");
      pending = {
        id: n,
        method,
        resolve,
        reject,
        timer,
        signal: external,
        abort,
      };
      external?.addEventListener("abort", abort, { once: true });
      worker.postMessage({ id: n, method, data });
    });
  };
  return Object.freeze({
    manifest,
    get closed() {
      return closed;
    },
    async close() {
      await stop("closed");
    },
    readSignals(r) {
      if (
        !r ||
        typeof (r.startFrame ?? 0n) !== "bigint" ||
        !Number.isSafeInteger(r.frameCount) ||
        r.frameCount < 0
      )
        return Promise.reject(new WfdbError("input"));
      return request(
        "signals",
        { startFrame: r.startFrame ?? 0n, frameCount: r.frameCount },
        r.signal,
      );
    },
    verifyChecksums(s) {
      return request("checksums", {}, s);
    },
    readAnnotations(r) {
      if (
        !r ||
        typeof r.annotator !== "string" ||
        !Object.hasOwn(annotations, r.annotator) ||
        !Number.isInteger(r.limit ?? 128) ||
        (r.limit ?? 128) < 1 ||
        (r.limit ?? 128) > 4096
      )
        return Promise.reject(new WfdbError("input"));
      return request(
        "annotations",
        { annotator: r.annotator, limit: r.limit ?? 128 },
        r.signal,
      );
    },
  });
}
export function wfdbDevice(options = {}) {
  return define({
    ...options,
    open: (input, signal) => openWfdbFiles({ ...input, signal }),
  });
}
