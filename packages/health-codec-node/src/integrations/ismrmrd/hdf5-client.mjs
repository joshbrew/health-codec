import { spawn } from "node:child_process";
import { isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";
import {
  IsmrmrdHdf5Error,
  decodeIsmrmrdHdf5Record,
} from "health-codec/files/ismrmrd-hdf5";
export const ismrmrdHdf5Requirements = Object.freeze({
  runtime: "Python >=3.11",
  testedH5py: "3.15.1",
  testedHdf5: "1.14.6",
  install: "<your Python> -m pip install h5py==3.15.1",
  implicitDownloads: false,
  browserNative: false,
});
const bound = (v, def, max) => {
  v ??= def;
  if (!Number.isSafeInteger(v) || v < 1 || v > max)
    throw new IsmrmrdHdf5Error("input");
  return v;
};
const allowed = new Set([
  "input",
  "schema",
  "bounds",
  "ambiguous-group",
  "version",
  "unsupported",
  "busy",
  "closed",
  "aborted",
  "io",
  "timeout",
  "backend",
  "backend-missing",
  "text",
]);
export async function openIsmrmrdHdf5File(input) {
  if (
    !input ||
    typeof input.path !== "string" ||
    !isAbsolute(input.path) ||
    input.path.length > 4096 ||
    input.path.includes("\0") ||
    (input.group !== undefined &&
      (typeof input.group !== "string" ||
        !input.group.startsWith("/") ||
        input.group.includes("\0") ||
        input.group.length > 512)) ||
    (input.pythonPath !== undefined &&
      (typeof input.pythonPath !== "string" ||
        !input.pythonPath ||
        input.pythonPath.includes("\0") ||
        input.pythonPath.length > 4096))
  )
    throw new IsmrmrdHdf5Error("input");
  const timeoutMs = bound(input.timeoutMs, 30000, 120000),
    readTimeoutMs = bound(input.readTimeoutMs, timeoutMs, 120000),
    signal = input.signal,
    config = {
      path: input.path,
      group: input.group,
      maxFileBytes: bound(input.maxFileBytes, 34359738368, 1099511627776),
      maxReadBytes: bound(input.maxReadBytes, 8388608, 67108864),
      maxMetadataBytes: bound(input.maxMetadataBytes, 1048576, 16777216),
      maxChunkBytes: bound(input.maxChunkBytes, 16777216, 67108864),
      maxEntries: bound(input.maxEntries, 256, 4096),
      maxDimensions: bound(input.maxDimensions, 16, 32),
    };
  if (signal?.aborted) throw new IsmrmrdHdf5Error("aborted");
  const child = spawn(
    input.pythonPath ?? (process.platform === "win32" ? "python" : "python3"),
    ["-I", "-u", fileURLToPath(new URL("./hdf5_bridge.py", import.meta.url))],
    {
      windowsHide: true,
      shell: false,
      stdio: ["pipe", "pipe", "ignore"],
      env: {
        ...process.env,
        HDF5_PLUGIN_PRELOAD: "::",
        HDF5_PLUGIN_PATH: "",
        PYTHONDONTWRITEBYTECODE: "1",
        OPENBLAS_NUM_THREADS: "1",
        OMP_NUM_THREADS: "1",
        MKL_NUM_THREADS: "1",
        NUMEXPR_NUM_THREADS: "1",
      },
    },
  );
  let closed = false,
    closing,
    pending,
    next = 0,
    awaitingReady = true,
    resolveReady,
    rejectReady,
    exitResolve;
  const exited = new Promise((resolve) => (exitResolve = resolve)),
    ready = new Promise((resolve, reject) => {
      resolveReady = resolve;
      rejectReady = reject;
    });
  let header = new Uint8Array(8),
    headAt = 0,
    jsonBytes,
    body,
    jsonAt = 0,
    bodyAt = 0;
  const initDeadline = performance.now() + timeoutMs;
  const initTimer = setTimeout(() => void stop("timeout"), timeoutMs);
  initTimer.unref();
  function stop(code) {
    if (closed) return closing;
    closed = true;
    clearTimeout(initTimer);
    signal?.removeEventListener("abort", abort);
    rejectReady(new IsmrmrdHdf5Error(code));
    if (pending) {
      clearTimeout(pending.timer);
      pending.reject(new IsmrmrdHdf5Error(code));
      pending = undefined;
    }
    header = new Uint8Array(0);
    jsonBytes = body = undefined;
    child.stdin.destroy();
    child.stdout.destroy();
    if (child.exitCode === null) child.kill("SIGKILL");
    return (closing = exited.then(() => {}));
  }
  const abort = () => void stop("aborted");
  signal?.addEventListener("abort", abort, { once: true });
  child.on("error", (e) => {
    exitResolve();
    void stop(e.code === "ENOENT" ? "backend-missing" : "backend");
  });
  child.on("close", () => {
    exitResolve();
    if (!closed) void stop("backend");
  });
  child.stdin.on("error", () => void stop("io"));
  child.stdout.on("error", () => void stop("io"));
  function deliver(meta, bytes) {
    if (
      (awaitingReady && performance.now() >= initDeadline) ||
      (pending && performance.now() >= pending.deadline)
    ) {
      void stop("timeout");
      return;
    }
    if (meta.type === "failed") {
      void stop(allowed.has(meta.code) ? meta.code : "backend");
      return;
    }
    if (awaitingReady) {
      if (meta.type !== "ready" || bytes.length)
        throw new IsmrmrdHdf5Error("backend");
      awaitingReady = false;
      clearTimeout(initTimer);
      resolveReady(meta.manifest);
      return;
    }
    if (meta.type !== "reply" || !pending || meta.id !== pending.id)
      throw new IsmrmrdHdf5Error("backend");
    const p = pending;
    pending = undefined;
    clearTimeout(p.timer);
    if (meta.code) {
      p.reject(
        new IsmrmrdHdf5Error(allowed.has(meta.code) ? meta.code : "backend"),
      );
      return;
    }
    try {
      p.resolve(
        meta.value.kind === "stats"
          ? Object.freeze({
              peakVlenBytes: meta.value.peakVlenBytes,
              deniedVlenAllocations: meta.value.deniedVlenAllocations,
            })
          : decodeIsmrmrdHdf5Record(meta.value, bytes, { takeOwnership: true }),
      );
    } catch (e) {
      p.reject(
        e instanceof IsmrmrdHdf5Error ? e : new IsmrmrdHdf5Error("schema"),
      );
      void stop("schema");
    }
  }
  child.stdout.on("data", (chunk) => {
    if (closed) return;
    let at = 0;
    try {
      while (at < chunk.length) {
        if (!awaitingReady && !pending) throw new IsmrmrdHdf5Error("backend");
        if (headAt < 8) {
          const n = Math.min(8 - headAt, chunk.length - at);
          header.set(chunk.subarray(at, at + n), headAt);
          headAt += n;
          at += n;
          if (headAt < 8) continue;
          const v = new DataView(header.buffer),
            j = v.getUint32(0, true),
            b = v.getUint32(4, true);
          if (
            j > 1048576 ||
            b > config.maxReadBytes + config.maxMetadataBytes + 1024
          )
            throw new IsmrmrdHdf5Error("bounds");
          jsonBytes = new Uint8Array(j);
          body = new Uint8Array(b);
        }
        if (jsonAt < jsonBytes.length) {
          const n = Math.min(jsonBytes.length - jsonAt, chunk.length - at);
          jsonBytes.set(chunk.subarray(at, at + n), jsonAt);
          at += n;
          jsonAt += n;
          if (jsonAt < jsonBytes.length) continue;
        }
        if (bodyAt < body.length) {
          const n = Math.min(body.length - bodyAt, chunk.length - at);
          body.set(chunk.subarray(at, at + n), bodyAt);
          at += n;
          bodyAt += n;
          if (bodyAt < body.length) continue;
        }
        const meta = JSON.parse(
            new TextDecoder("utf-8", { fatal: true }).decode(jsonBytes),
          ),
          value = body;
        headAt = jsonAt = bodyAt = 0;
        jsonBytes = body = undefined;
        deliver(meta, value);
        if (closed) return;
      }
    } catch (e) {
      void stop(e instanceof IsmrmrdHdf5Error ? e.code : "backend");
    }
  });
  child.stdin.write(JSON.stringify(config) + "\n");
  let manifest;
  try {
    manifest = await ready;
  } catch (e) {
    await closing;
    throw e;
  }
  function request(method, options = {}) {
    if (closed)
      return Promise.reject(
        new IsmrmrdHdf5Error(signal?.aborted ? "aborted" : "closed"),
      );
    if (pending) return Promise.reject(new IsmrmrdHdf5Error("busy"));
    const index = options.index ?? 0;
    if (
      !Number.isSafeInteger(index) ||
      index < 0 ||
      (options.path !== undefined &&
        (typeof options.path !== "string" ||
          options.path.length > 512 ||
          options.path.includes("\0")))
    )
      return Promise.reject(new IsmrmrdHdf5Error("input"));
    return new Promise((resolve, reject) => {
      const id = ++next,
        timer = setTimeout(() => void stop("timeout"), readTimeoutMs);
      timer.unref();
      pending = {
        id,
        timer,
        resolve,
        reject,
        deadline: performance.now() + readTimeoutMs,
      };
      child.stdin.write(
        JSON.stringify({
          id,
          method,
          index,
          ...(options.path !== undefined ? { path: options.path } : {}),
        }) + "\n",
      );
    });
  }
  return Object.freeze({
    manifest,
    get closed() {
      return closed;
    },
    readAcquisition: (index) => request("readAcquisition", { index }),
    readAcquisitionHeader: (index) =>
      request("readAcquisitionHeader", { index }),
    readWaveformHeader: (index) => request("readWaveformHeader", { index }),
    readImageHeader: (path, index) =>
      request("readImageHeader", { path, index }),
    readWaveform: (index) => request("readWaveform", { index }),
    readImage: (path, index) => request("readImage", { path, index }),
    readArray: (path, index) => request("readArray", { path, index }),
    readText: (path) => request("readText", { path }),
    stats: () => request("stats"),
    async close() {
      await stop("closed");
    },
  });
}
