import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { WfdbError } from "health-codec/files/wfdb";
/** Parent-owned persistent decoder process. No shell,automatic installs,stdio logs or eager dataset decode. */
export async function openFlacProcess(config, files, limits, signal) {
  const child = spawn(
    config.pythonPath,
    ["-I", "-u", fileURLToPath(new URL("./flac_bridge.py", import.meta.url))],
    {
      windowsHide: true,
      shell: false,
      stdio: ["pipe", "pipe", "ignore"],
      env: {
        ...process.env,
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
    id = 0,
    readyResolve,
    readyReject,
    exitResolve,
    initial = true;
  const exited = new Promise((r) => (exitResolve = r)),
    ready = new Promise((r, j) => {
      readyResolve = r;
      readyReject = j;
    });
  let header = new Uint8Array(8),
    ha = 0,
    json,
    body,
    ja = 0,
    ba = 0;
  const initDeadline = performance.now() + limits.timeoutMs;
  const stop = (code) => {
    if (closed) return closing;
    closed = true;
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
    readyReject(new WfdbError(code));
    if (pending) {
      clearTimeout(pending.timer);
      pending.reject(new WfdbError(code));
      pending = undefined;
    }
    header = new Uint8Array();
    json = body = undefined;
    child.stdin.destroy();
    child.stdout.destroy();
    if (child.exitCode === null) child.kill("SIGKILL");
    return (closing = exited.then(() => {}));
  };
  const abort = () => void stop("aborted"),
    timer = setTimeout(() => void stop("timeout"), limits.timeoutMs);
  signal?.addEventListener("abort", abort, { once: true });
  if (signal?.aborted) abort();
  child.on("error", () => {
    exitResolve();
    void stop("unsupported");
  });
  child.on("close", () => {
    exitResolve();
    if (!closed) void stop("io");
  });
  child.stdin.on("error", () => void stop("io"));
  child.stdout.on("error", () => void stop("io"));
  function deliver(meta, bytes) {
    if (
      (initial && performance.now() >= initDeadline) ||
      (pending && performance.now() >= pending.deadline)
    )
      return void stop("timeout");
    if (meta.type === "failed")
      return void stop(meta.code === "unsupported" ? "unsupported" : "io");
    if (initial) {
      if (meta.type !== "ready" || bytes.length) throw new WfdbError("io");
      initial = false;
      clearTimeout(timer);
      readyResolve(
        Object.freeze({
          soundfile: meta.soundfile,
          libsndfile: meta.libsndfile,
        }),
      );
      return;
    }
    if (!pending || meta.type !== "reply" || meta.id !== pending.id)
      throw new WfdbError("io");
    const p = pending;
    pending = undefined;
    clearTimeout(p.timer);
    if (meta.code)
      p.reject(
        new WfdbError(
          [
            "bounds",
            "truncated",
            "format",
            "input",
            "unsupported",
            "io",
          ].includes(meta.code)
            ? meta.code
            : "io",
        ),
      );
    else p.resolve({ value: meta.value, bytes });
  }
  child.stdout.on("data", (chunk) => {
    if (closed) return;
    let at = 0;
    try {
      while (at < chunk.length) {
        if (!initial && !pending) throw new WfdbError("io");
        if (ha < 8) {
          const n = Math.min(8 - ha, chunk.length - at);
          header.set(chunk.subarray(at, at + n), ha);
          ha += n;
          at += n;
          if (ha < 8) continue;
          const v = new DataView(header.buffer),
            j = v.getUint32(0, true),
            b = v.getUint32(4, true);
          if (j > 4096 || b > limits.maxReadBytes)
            throw new WfdbError("bounds");
          json = new Uint8Array(j);
          body = new Uint8Array(b);
        }
        if (ja < json.length) {
          const n = Math.min(json.length - ja, chunk.length - at);
          json.set(chunk.subarray(at, at + n), ja);
          ja += n;
          at += n;
          if (ja < json.length) continue;
        }
        if (ba < body.length) {
          const n = Math.min(body.length - ba, chunk.length - at);
          body.set(chunk.subarray(at, at + n), ba);
          ba += n;
          at += n;
          if (ba < body.length) continue;
        }
        const meta = JSON.parse(
            new TextDecoder("utf-8", { fatal: true }).decode(json),
          ),
          bytes = body;
        ha = ja = ba = 0;
        json = body = undefined;
        deliver(meta, bytes);
        if (closed) return;
      }
    } catch (e) {
      void stop(e instanceof WfdbError ? e.code : "io");
    }
  });
  child.stdin.write(
    JSON.stringify({
      files,
      maxMetadataBytes: config.maxMetadataBytes ?? 1048576,
      maxReadBytes: limits.maxReadBytes,
      maxFileBytes: limits.maxFileBytes,
    }) + "\n",
  );
  let backend;
  try {
    backend = await ready;
  } catch (e) {
    await closing;
    throw e;
  }
  return Object.freeze({
    backend,
    pid: child.pid,
    close: () => stop("closed"),
    request(method, path, data = {}) {
      if (closed) return Promise.reject(new WfdbError("closed"));
      if (pending) return Promise.reject(new WfdbError("busy"));
      return new Promise((resolve, reject) => {
        const ident = ++id;
        pending = {
          id: ident,
          deadline: performance.now() + limits.timeoutMs,
          resolve,
          reject,
          timer: setTimeout(() => void stop("timeout"), limits.timeoutMs),
        };
        child.stdin.write(
          JSON.stringify({ id: ident, method, path, ...data }) + "\n",
        );
      });
    },
  });
}
