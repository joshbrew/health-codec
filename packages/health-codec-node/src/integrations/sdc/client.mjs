/** Owned optional SDC process; importing does not load Python,open sockets or install anything. */
import { spawn } from "node:child_process";
import { isAbsolute } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import {
  SdcError,
  decodeSdcMessage,
  SdcVersionTracker,
} from "health-codec/clinical/sdc";
export const sdcRequirements = Object.freeze({
  runtime: "Python >=3.10,<3.15",
  backend: "sdc11073",
  version: "3.0.0",
  install: "<your Python> -m pip install sdc11073==3.0.0",
  implicitDownloads: false,
  browserNative: false,
  upstreamStatus:
    "Testing/demonstration;upstream excludes medical products,clinical trials/studies and clinical routine. Not SDPi conformance certification.",
});
const codes = new Set([
  "input",
  "schema",
  "bounds",
  "unsupported",
  "aborted",
  "closed",
  "busy",
  "timeout",
  "backend",
  "backend-missing",
  "backend-version",
  "overflow",
  "disconnected",
  "io",
]);
const bound = (v, d, max, min = 1) => {
  v ??= d;
  if (!Number.isSafeInteger(v) || v < min || v > max)
    throw new SdcError("input");
  return v;
};
const text = (v, max = 4096) =>
  typeof v === "string" &&
  v.length > 0 &&
  v.length <= max &&
  !/[\x00-\x1f\x7f]/.test(v);
const path = (p) => text(p) && isAbsolute(p);
export const sdcReportNames = Object.freeze([
  "EpisodicMetricReport",
  "EpisodicAlertReport",
  "EpisodicComponentReport",
  "EpisodicOperationalStateReport",
  "EpisodicContextReport",
  "PeriodicMetricReport",
  "PeriodicAlertReport",
  "PeriodicComponentReport",
  "PeriodicOperationalStateReport",
  "PeriodicContextReport",
  "DescriptionModificationReport",
  "WaveformStream",
  "SystemErrorReport",
]);
export async function connectSdc(input) {
  if (!input || typeof input !== "object" || !path(input.pythonPath))
    throw new SdcError("input");
  let url;
  try {
    url = new URL(input.providerUrl);
  } catch {
    throw new SdcError("input");
  }
  if (
    !text(input.providerUrl) ||
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.hash ||
    url.search
  )
    throw new SdcError("input");
  // Insecure transport requires an explicit local demo opt-in; TLS never falls back to HTTP.
  if (
    (url.protocol === "http:" && input.allowInsecureDemo !== true) ||
    (url.protocol === "https:" &&
      (!input.tls ||
        !["keyFile", "certFile", "caFile"].every((k) => path(input.tls[k]))))
  )
    throw new SdcError("input");
  const timeout = bound(input.timeoutMs, 35000, 120000),
    maxMessageBytes = bound(input.maxMessageBytes, 8388608, 16777216, 1024),
    maxQueueReports = bound(input.maxQueueReports, 64, 256),
    maxQueueBytes = bound(input.maxQueueBytes, 16777216, 67108864, 1024);
  if (
    maxQueueBytes < maxMessageBytes ||
    (input.signal !== undefined && !(input.signal instanceof AbortSignal))
  )
    throw new SdcError("input");
  if (input.signal?.aborted) throw new SdcError("aborted");
  const reports =
    input.reports ?? sdcReportNames.filter((n) => !n.startsWith("Periodic"));
  if (
    !Array.isArray(reports) ||
    !reports.length ||
    reports.length > sdcReportNames.length ||
    new Set(reports).size !== reports.length ||
    reports.some((r) => !sdcReportNames.includes(r))
  )
    throw new SdcError("input");
  const child = spawn(
    input.pythonPath,
    ["-I", "-B", "-u", fileURLToPath(new URL("./bridge.py", import.meta.url))],
    {
      cwd: tmpdir(),
      windowsHide: true,
      shell: false,
      stdio: ["pipe", "pipe", "ignore"],
    },
  );
  const tracker = new SdcVersionTracker();
  let closed = false,
    pending,
    ready = true,
    backend,
    initial,
    closing,
    id = 0,
    head = Buffer.alloc(8),
    headAt = 0,
    meta,
    body,
    ma = 0,
    ba = 0,
    decoding = false;
  let resolveReady, rejectReady, resolveExit;
  const exited = new Promise((r) => (resolveExit = r)),
    started = new Promise((r, j) => {
      resolveReady = r;
      rejectReady = j;
    }),
    deadline = performance.now() + timeout;
  const timer = setTimeout(() => void stop("timeout"), timeout);
  timer.unref();
  function stop(code, graceful = false) {
    if (closed) return closing;
    closed = true;
    clearTimeout(timer);
    input.signal?.removeEventListener("abort", abort);
    rejectReady(new SdcError(code));
    if (pending) {
      pending.reject(new SdcError(code));
      pending = undefined;
      graceful = false;
    }
    head = Buffer.alloc(0);
    body = meta = undefined;
    child.stdout.destroy();
    let kill;
    if (graceful && child.exitCode === null) {
      child.stdin.end('{"operation":"close"}\n');
      kill = setTimeout(() => child.kill("SIGKILL"), 1000);
      kill.unref();
    } else {
      child.stdin.destroy();
      if (child.exitCode === null) child.kill("SIGKILL");
    }
    closing = exited.then(() => {
      clearTimeout(kill);
    });
    return closing;
  }
  const abort = () => void stop("aborted");
  input.signal?.addEventListener("abort", abort, { once: true });
  child.on("error", (e) => {
    resolveExit();
    void stop(e.code === "ENOENT" ? "backend-missing" : "backend");
  });
  child.on("close", () => {
    resolveExit();
    if (!closed) void stop("backend");
  });
  child.stdin.on("error", () => void stop("io"));
  child.stdout.on("error", () => void stop("io"));
  async function deliver(m, b) {
    if (m.type === "failed") {
      void stop(codes.has(m.code) ? m.code : "backend");
      return;
    }
    if (ready) {
      if (performance.now() >= deadline) throw new SdcError("timeout");
      if (
        m.type !== "ready" ||
        m.backend?.kind !== "sdc11073-python" ||
        m.backend.version !== "3.0.0"
      )
        throw new SdcError("backend");
      initial = await decodeSdcMessage(b, {
        expected: "GetMdibResponse",
        maxBytes: maxMessageBytes,
        signal: input.signal,
      });
      if (!initial.version) throw new SdcError("schema");
      tracker.observe(initial);
      backend = Object.freeze(m.backend);
      if (closed) return;
      if (performance.now() >= deadline) throw new SdcError("timeout");
      ready = false;
      decoding = false;
      clearTimeout(timer);
      resolveReady();
      return;
    }
    const p = pending;
    if (
      !p ||
      m.type !== "reply" ||
      m.id !== p.id ||
      performance.now() >= p.deadline
    )
      throw new SdcError("backend");
    let value;
    if (p.operation === "take") {
      if (!Array.isArray(m.lengths) || m.lengths.length > p.maxReports)
        throw new SdcError("schema");
      let at = 0;
      const rows = [];
      for (const size of m.lengths) {
        if (
          !Number.isSafeInteger(size) ||
          size < 1 ||
          size > maxMessageBytes ||
          at + size > b.length
        )
          throw new SdcError("bounds");
        const d = await decodeSdcMessage(b.subarray(at, at + size), {
          maxBytes: maxMessageBytes,
          signal: p.signal,
        });
        at += size;
        if (!reports.includes(d.name) || !d.version)
          throw new SdcError("schema");
        rows.push(
          Object.freeze({ decoded: d, continuity: tracker.observe(d) }),
        );
      }
      if (at !== b.length) throw new SdcError("schema");
      value = Object.freeze(rows);
    } else {
      const expected = {
        snapshot: "GetMdibResponse",
        states: "GetMdStateResponse",
        descriptions: "GetMdDescriptionResponse",
        contexts: "GetContextStatesResponse",
      }[p.operation];
      value = await decodeSdcMessage(b, {
        expected,
        maxBytes: maxMessageBytes,
        signal: p.signal,
      });
      if (!value.version) throw new SdcError("schema");
      if (p.operation === "snapshot") tracker.observe(value);
    }
    if (closed) return;
    if (performance.now() >= p.deadline) throw new SdcError("timeout");
    pending = undefined;
    decoding = false;
    p.resolve(value);
  }
  child.stdout.on("data", (chunk) => {
    if (closed) return;
    let at = 0;
    try {
      if (decoding) throw new SdcError("backend");
      while (at < chunk.length) {
        if (!ready && !pending) throw new SdcError("backend");
        if (headAt < 8) {
          let n = Math.min(8 - headAt, chunk.length - at);
          chunk.copy(head, headAt, at, at + n);
          headAt += n;
          at += n;
          if (headAt < 8) continue;
          const a = head.readUInt32LE(0),
            b = head.readUInt32LE(4);
          if (a < 1 || a > 65536 || b > maxQueueBytes)
            throw new SdcError("bounds");
          meta = Buffer.alloc(a);
          body = Buffer.alloc(b);
        }
        if (ma < meta.length) {
          let n = Math.min(meta.length - ma, chunk.length - at);
          chunk.copy(meta, ma, at, at + n);
          ma += n;
          at += n;
          if (ma < meta.length) continue;
        }
        if (ba < body.length) {
          let n = Math.min(body.length - ba, chunk.length - at);
          chunk.copy(body, ba, at, at + n);
          ba += n;
          at += n;
          if (ba < body.length) continue;
        }
        if (at !== chunk.length) throw new SdcError("backend");
        const m = JSON.parse(
            new TextDecoder("utf-8", { fatal: true }).decode(meta),
          ),
          b = body;
        headAt = ma = ba = 0;
        meta = body = undefined;
        decoding = true;
        deliver(m, b)
          .catch((e) => void stop(e instanceof SdcError ? e.code : "schema"))
          .finally(() => {
            decoding = false;
          });
      }
    } catch (e) {
      void stop(e instanceof SdcError ? e.code : "backend");
    }
  });
  function request(operation, handles, read = {}) {
    if (closed) return Promise.reject(new SdcError("closed"));
    if (pending || decoding) return Promise.reject(new SdcError("busy"));
    if (
      !read ||
      typeof read !== "object" ||
      Array.isArray(read) ||
      (read.signal !== undefined && !(read.signal instanceof AbortSignal))
    )
      return Promise.reject(new SdcError("input"));
    if (read.signal?.aborted) return Promise.reject(new SdcError("aborted"));
    if (
      handles !== undefined &&
      (!Array.isArray(handles) ||
        handles.length < 1 ||
        handles.length > 256 ||
        new Set(handles).size !== handles.length ||
        handles.some((h) => !text(h, 1024)))
    )
      return Promise.reject(new SdcError("input"));
    let waitMs, maxReports;
    try {
      waitMs = bound(read.waitMs, 0, Math.min(30000, timeout - 1), 0);
      maxReports = bound(read.maxReports, 16, 64);
    } catch (e) {
      return Promise.reject(e);
    }
    return new Promise((resolve, reject) => {
      const requestId = ++id,
        abortRead = () => void stop("aborted"),
        t = setTimeout(() => void stop("timeout"), timeout);
      t.unref();
      const finish = () => {
        clearTimeout(t);
        read.signal?.removeEventListener("abort", abortRead);
      };
      pending = {
        id: requestId,
        operation,
        signal: read.signal,
        maxReports,
        deadline: performance.now() + timeout,
        resolve: (v) => {
          finish();
          resolve(v);
        },
        reject: (e) => {
          finish();
          reject(e);
        },
      };
      read.signal?.addEventListener("abort", abortRead, { once: true });
      child.stdin.write(
        JSON.stringify({
          id: requestId,
          operation,
          handles,
          waitMs,
          maxReports,
        }) + "\n",
      );
    });
  }
  child.stdin.write(
    JSON.stringify({
      providerUrl: input.providerUrl,
      tls:
        url.protocol === "https:"
          ? {
              keyFile: input.tls.keyFile,
              certFile: input.tls.certFile,
              caFile: input.tls.caFile,
            }
          : null,
      maxMessageBytes,
      maxQueueBytes,
      maxQueueReports,
      reports,
      socketTimeout: Math.max(1, Math.min(10, Math.floor(timeout / 2000))),
    }) + "\n",
  );
  try {
    await started;
  } catch (e) {
    await closing;
    throw e;
  }
  return Object.freeze({
    backend,
    initial,
    reports: Object.freeze([...reports]),
    get closed() {
      return closed;
    },
    snapshot: (r) => request("snapshot", undefined, r),
    getMdState: (h, r) => request("states", h, r),
    getMdDescription: (h, r) => request("descriptions", h, r),
    getContextStates: (h, r) => request("contexts", h, r),
    take: (r) => request("take", undefined, r),
    close: () => stop("closed", true),
  });
}
