import { spawn } from "node:child_process";
import { mkdtemp, writeFile, unlink, rmdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { isAbsolute, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  OpenIceError,
  openIceSelection,
  openIceConnectorXml,
  openIceTypeModel,
  decodeOpenIceBatch,
} from "health-codec/clinical/openice";
export const openIceRequirements = Object.freeze({
  runtime: "Python >=3.11",
  backend: "rticonnextdds-connector",
  version: "1.2.4",
  install: "<your Python> -m pip install rticonnextdds-connector==1.2.4",
  upstreamStatus:
    "Deprecated upstream;explicit compatibility backend. RTI licensing/platform conditions apply.",
  implicitDownloads: false,
  browserNative: false,
});
const allowed = new Set([
  "input",
  "schema",
  "bounds",
  "busy",
  "closed",
  "aborted",
  "timeout",
  "backend",
  "backend-missing",
  "backend-version",
  "io",
]);
const bound = (v, d, max) => {
  v ??= d;
  if (!Number.isSafeInteger(v) || v < 1 || v > max)
    throw new OpenIceError("input");
  return v;
};
/** All native DDS work lives in this owned process. Imports never load RTI,open sockets,read config or install a backend. */
export async function connectOpenIce(input) {
  const selection = openIceSelection(input);
  if (
    typeof input.pythonPath !== "string" ||
    !isAbsolute(input.pythonPath) ||
    input.pythonPath.length > 4096 ||
    input.pythonPath.includes("\0")
  )
    throw new OpenIceError("input");
  const timeout = bound(input.timeoutMs, 35000, 120000),
    maxBody = bound(input.maxReadBytes, 8388608, 16777216),
    signal = input.signal;
  if (signal !== undefined && !(signal instanceof AbortSignal))
    throw new OpenIceError("input");
  if (signal?.aborted) throw new OpenIceError("aborted");
  // Parent owns these exact temporary paths. No recursive deletion or dataset-derived file path exists.
  const folder = await mkdtemp(join(tmpdir(), "health-codec-openice-")),
    xmlPath = join(folder, "reader.xml");
  try {
    await writeFile(xmlPath, openIceConnectorXml(selection), {
      mode: 0o600,
      flag: "wx",
    });
  } catch {
    await unlink(xmlPath).catch(() => {});
    await rmdir(folder).catch(() => {});
    throw new OpenIceError("io");
  }
  if (signal?.aborted) {
    await unlink(xmlPath);
    await rmdir(folder);
    throw new OpenIceError("aborted");
  }
  const child = spawn(
    input.pythonPath,
    ["-I", "-B", "-u", fileURLToPath(new URL("./bridge.py", import.meta.url))],
    {
      cwd: folder,
      windowsHide: true,
      shell: false,
      stdio: ["pipe", "pipe", "ignore"],
      env: {
        ...process.env,
        NDDS_QOS_PROFILES: "",
        PYTHONDONTWRITEBYTECODE: "1",
      },
    },
  );
  let closed = false,
    closing,
    pending,
    id = 0,
    awaitingReady = true,
    resolveReady,
    rejectReady,
    resolveExit;
  const exited = new Promise((r) => (resolveExit = r)),
    ready = new Promise((r, j) => {
      resolveReady = r;
      rejectReady = j;
    });
  let header = Buffer.alloc(8),
    headAt = 0,
    json,
    body,
    jsonAt = 0,
    bodyAt = 0,
    killTimer;
  const initDeadline = performance.now() + timeout,
    initTimer = setTimeout(() => void stop("timeout"), timeout);
  initTimer.unref();
  function stop(code, graceful = false) {
    if (closed) return closing;
    closed = true;
    clearTimeout(initTimer);
    signal?.removeEventListener("abort", abort);
    rejectReady(new OpenIceError(code));
    if (pending) {
      clearTimeout(pending.timer);
      pending.reject(new OpenIceError(code));
      pending = undefined;
      graceful = false;
    }
    header = Buffer.alloc(0);
    json = body = undefined;
    child.stdout.destroy();
    if (graceful && child.exitCode === null) {
      child.stdin.end('{"operation":"close"}\n');
      killTimer = setTimeout(() => child.kill("SIGKILL"), 1000);
      killTimer.unref();
    } else {
      child.stdin.destroy();
      if (child.exitCode === null) child.kill("SIGKILL");
    }
    closing = exited.then(async () => {
      clearTimeout(killTimer);
      await unlink(xmlPath).catch(() => {});
      await rmdir(folder).catch(() => {});
    });
    return closing;
  }
  const abort = () => void stop("aborted");
  signal?.addEventListener("abort", abort, { once: true });
  child.on("error", (error) => {
    resolveExit();
    void stop(error.code === "ENOENT" ? "backend-missing" : "backend");
  });
  child.on("close", () => {
    resolveExit();
    if (!closed) void stop("backend");
  });
  child.stdin.on("error", () => void stop("io"));
  child.stdout.on("error", () => void stop("io"));
  const deliver = (meta, bytes) => {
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
      if (
        meta.type !== "ready" ||
        bytes.length ||
        meta.backend?.kind !== "rti-connector-python" ||
        meta.backend.version !== "1.2.4" ||
        typeof meta.backend.nativeVersion !== "string" ||
        meta.backend.nativeVersion.length > 4096
      )
        throw new OpenIceError("backend");
      awaitingReady = false;
      clearTimeout(initTimer);
      resolveReady(Object.freeze(meta.backend));
      return;
    }
    if (meta.type !== "reply" || !pending || meta.id !== pending.id)
      throw new OpenIceError("backend");
    const p = pending;
    pending = undefined;
    clearTimeout(p.timer);
    try {
      if (p.operation === "take")
        p.resolve(decodeOpenIceBatch(meta.value, bytes, selection));
      else if (p.operation === "all") {
        const rows = meta.value?.batches,
          names = Object.keys(selection.readers),
          output = Object.create(null);
        if (!Array.isArray(rows) || rows.length !== names.length)
          throw new OpenIceError("schema");
        let at = 0;
        for (let i = 0; i < rows.length; i++) {
          const row = rows[i];
          if (
            !row ||
            row.value?.reader !== names[i] ||
            !Number.isSafeInteger(row.bytes) ||
            row.bytes < 0 ||
            at + row.bytes > bytes.length
          )
            throw new OpenIceError("schema");
          output[names[i]] = decodeOpenIceBatch(
            row.value,
            bytes.subarray(at, at + row.bytes),
            selection,
          );
          at += row.bytes;
        }
        if (at !== bytes.length) throw new OpenIceError("schema");
        p.resolve(Object.freeze(output));
      } else {
        if (
          bytes.length ||
          !Array.isArray(meta.value) ||
          meta.value.length > 256 ||
          meta.value.some(
            (x) =>
              !x ||
              (x.name !== null &&
                (typeof x.name !== "string" || x.name.length > 1024)),
          )
        )
          throw new OpenIceError("schema");
        p.resolve(
          Object.freeze(meta.value.map((x) => Object.freeze({ name: x.name }))),
        );
      }
    } catch (error) {
      p.reject(
        error instanceof OpenIceError ? error : new OpenIceError("schema"),
      );
      void stop("schema");
    }
  };
  child.stdout.on("data", (chunk) => {
    if (closed) return;
    let at = 0;
    try {
      while (at < chunk.length) {
        if (!awaitingReady && !pending) throw new OpenIceError("backend");
        if (headAt < 8) {
          const n = Math.min(8 - headAt, chunk.length - at);
          chunk.copy(header, headAt, at, at + n);
          headAt += n;
          at += n;
          if (headAt < 8) continue;
          const a = header.readUInt32LE(0),
            b = header.readUInt32LE(4);
          if (a < 1 || a > 1048576 || b > maxBody)
            throw new OpenIceError("bounds");
          json = Buffer.alloc(a);
          body = Buffer.alloc(b);
        }
        if (jsonAt < json.length) {
          const n = Math.min(json.length - jsonAt, chunk.length - at);
          chunk.copy(json, jsonAt, at, at + n);
          jsonAt += n;
          at += n;
          if (jsonAt < json.length) continue;
        }
        if (bodyAt < body.length) {
          const n = Math.min(body.length - bodyAt, chunk.length - at);
          chunk.copy(body, bodyAt, at, at + n);
          bodyAt += n;
          at += n;
          if (bodyAt < body.length) continue;
        }
        const meta = JSON.parse(
            new TextDecoder("utf-8", { fatal: true }).decode(json),
          ),
          bytes = body;
        headAt = jsonAt = bodyAt = 0;
        json = body = undefined;
        deliver(meta, bytes);
        if (closed) return;
      }
    } catch (error) {
      void stop(error instanceof OpenIceError ? error.code : "backend");
    }
  });
  function request(operation, reader, read = {}) {
    if (closed) return Promise.reject(new OpenIceError("closed"));
    if (pending) return Promise.reject(new OpenIceError("busy"));
    if (operation !== "all" && !Object.hasOwn(selection.readers, reader))
      return Promise.reject(new OpenIceError("input"));
    if (
      !read ||
      typeof read !== "object" ||
      Array.isArray(read) ||
      (read.signal !== undefined && !(read.signal instanceof AbortSignal))
    )
      return Promise.reject(new OpenIceError("input"));
    const waitMs = read.waitMs ?? 0;
    if (
      !Number.isInteger(waitMs) ||
      waitMs < 0 ||
      waitMs > 30000 ||
      waitMs >= timeout
    )
      return Promise.reject(new OpenIceError("input"));
    if (read.signal?.aborted)
      return Promise.reject(new OpenIceError("aborted"));
    return new Promise((resolve, reject) => {
      const abortRead = () => void stop("aborted"),
        requestId = ++id,
        timer = setTimeout(() => void stop("timeout"), timeout);
      timer.unref();
      const finish = () => read.signal?.removeEventListener("abort", abortRead);
      pending = {
        id: requestId,
        operation,
        timer,
        deadline: performance.now() + timeout,
        resolve: (value) => {
          finish();
          resolve(value);
        },
        reject: (error) => {
          finish();
          reject(error);
        },
      };
      read.signal?.addEventListener("abort", abortRead, { once: true });
      child.stdin.write(
        JSON.stringify({ id: requestId, operation, reader, waitMs }) + "\n",
      );
    });
  }
  child.stdin.write(
    JSON.stringify({ xmlPath, selection, model: openIceTypeModel }) + "\n",
  );
  let backend;
  try {
    backend = await ready;
  } catch (error) {
    await closing;
    throw error;
  }
  return Object.freeze({
    readers: selection.readers,
    selection,
    backend,
    get closed() {
      return closed;
    },
    take: (reader, requestOptions) => request("take", reader, requestOptions),
    takeAll: (requestOptions) => request("all", undefined, requestOptions),
    matchedPublications: (reader) => request("publications", reader),
    close: () => stop("closed", true),
  });
}
