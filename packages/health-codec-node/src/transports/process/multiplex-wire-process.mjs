import { spawn } from "node:child_process";
import { tmpdir } from "node:os";
import { encodeHealthWire, decodeHealthWire } from "health-codec/rpc/wire";
export class MultiplexProcessError extends Error {
  constructor(code) {
    super(`Native pipe: ${code}`);
    this.name = "MultiplexProcessError";
    this.code = code;
  }
}
/** Bounded concurrent canonical-wire pipe. Ordinary32 + reserved stop32 + terminal close.
 * Only called by an explicitly selected adapter;importing this file starts no process.
 */
export function openMultiplexWireProcess({
  executable,
  args = [],
  closeTimeoutMs = 5000,
  maxFrameBytes = 8388608,
  onFailure,
}) {
  const child = spawn(executable, args, {
    cwd: tmpdir(),
    windowsHide: true,
    shell: false,
    stdio: ["pipe", "pipe", "pipe"],
  });
  const pending = new Map(),
    late = new Set();
  let ordinary = 0,
    stops = 0,
    id = 0,
    closed = false,
    exited = false,
    closing,
    closeId,
    receipt,
    failure,
    stderrBytes = 0;
  let header = Buffer.alloc(4),
    headAt = 0,
    body,
    bodyAt = 0,
    exitResolve;
  const exit = new Promise((r) => (exitResolve = r));
  function finish(n, error, value) {
    const p = pending.get(n);
    if (!p) return;
    pending.delete(n);
    p.stop ? stops-- : ordinary--;
    clearTimeout(p.timer);
    p.signal?.removeEventListener("abort", p.abort);
    error ? p.reject(error) : p.resolve(value);
  }
  function write(value, reserved = false) {
    const bytes = encodeHealthWire(value, {
        maxBytes: 1048576,
        maxNodes: 4096,
        maxDepth: 32,
      }),
      h = Buffer.alloc(4);
    h.writeUInt32LE(bytes.length);
    if (
      child.stdin.writableLength + bytes.length >
      2097152 + (reserved ? 65536 : 0)
    )
      throw new MultiplexProcessError(reserved ? "capacity" : "busy");
    child.stdin.write(Buffer.concat([h, bytes]), (e) => {
      if (e && !closed) fail("transport");
    });
  }
  function close() {
    if (closing) return closing;
    closed = true;
    for (const n of pending.keys()) {
      late.add(n);
      finish(n, failure ?? new MultiplexProcessError("closed"));
    }
    closing = Promise.resolve().then(async () => {
      let forced = false,
        timer;
      const elapsed = new Promise(
        (r) =>
          (timer = setTimeout(() => {
            forced = true;
            child.kill("SIGKILL");
            r();
          }, closeTimeoutMs)),
      );
      if (!exited) {
        try {
          closeId = ++id;
          write({ id: closeId, method: "close", args: {} }, true);
          child.stdin.end();
        } catch {
          forced = true;
          child.kill("SIGKILL");
        }
      }
      await Promise.race([exit, elapsed]);
      clearTimeout(timer);
      return Object.freeze({
        ...(receipt ? { native: receipt } : {}),
        terminated: forced,
        forced: forced || !receipt || receipt.forced === true,
        processExited: exited,
        stderrBytes,
      });
    });
    return closing;
  }
  function fail(code) {
    if (failure) return;
    failure = new MultiplexProcessError(code);
    onFailure?.(failure);
    void close();
  }
  function receive(message) {
    if (!message || typeof message !== "object" || Array.isArray(message))
      throw new MultiplexProcessError("format");
    if (message.type === "failed") {
      if (message.cleanup && typeof message.cleanup === "object")
        receipt = message.cleanup;
      fail("source");
      return;
    }
    if (!Number.isSafeInteger(message.id) || message.id < 1)
      throw new MultiplexProcessError("format");
    if (message.id === closeId) {
      if (!Object.hasOwn(message, "value"))
        throw new MultiplexProcessError("format");
      receipt = message.value;
      return;
    }
    if (closed && late.delete(message.id)) return;
    if (!pending.has(message.id)) throw new MultiplexProcessError("format");
    if (performance.now() >= pending.get(message.id).expires) {
      fail("deadline");
      return;
    }
    if (Object.hasOwn(message, "error")) {
      const c = message.error?.code;
      const e = new MultiplexProcessError(
        [
          "busy",
          "superseded",
          "input",
          "permission",
          "unsupported",
          "deadline",
          "closed",
          "session",
          "sdk",
          "state",
          "source",
          "capacity",
        ].includes(c)
          ? c
          : "source",
      );
      if (
        Number.isInteger(message.error?.sdkCode) &&
        message.error.sdkCode >= -2147483648 &&
        message.error.sdkCode <= 2147483647
      )
        e.sdkCode = message.error.sdkCode;
      if (
        typeof message.error?.operation === "string" &&
        /^CoreSdk_[A-Za-z0-9_]{1,120}$/.test(message.error.operation)
      )
        e.operation = message.error.operation;
      finish(message.id, e);
    } else if (Object.hasOwn(message, "value"))
      finish(message.id, undefined, message.value);
    else throw new MultiplexProcessError("format");
  }
  child.stdout.on("data", (chunk) => {
    try {
      let at = 0;
      while (at < chunk.length) {
        if (!body) {
          const n = Math.min(4 - headAt, chunk.length - at);
          chunk.copy(header, headAt, at, at + n);
          headAt += n;
          at += n;
          if (headAt < 4) continue;
          const size = header.readUInt32LE();
          if (!size || size > maxFrameBytes)
            throw new MultiplexProcessError("capacity");
          body = Buffer.alloc(size);
          bodyAt = 0;
        }
        const n = Math.min(body.length - bodyAt, chunk.length - at);
        chunk.copy(body, bodyAt, at, at + n);
        bodyAt += n;
        at += n;
        if (bodyAt === body.length) {
          const frame = body;
          body = undefined;
          headAt = 0;
          receive(
            decodeHealthWire(frame, {
              maxBytes: maxFrameBytes,
              maxNodes: 1000000,
              maxDepth: 64,
            }),
          );
        }
      }
    } catch {
      fail("format");
    }
  });
  child.stderr.on("data", (b) => {
    stderrBytes = Math.min(Number.MAX_SAFE_INTEGER, stderrBytes + b.length);
  });
  child.stderr.on("error", () => {});
  for (const stream of [child.stdin, child.stdout])
    stream.on("error", () => {
      if (!closed) fail("transport");
    });
  child.on("error", (e) => {
    if (!child.pid) {
      exited = true;
      exitResolve();
    }
    fail(e.code === "ENOENT" ? "backend-missing" : "transport");
  });
  child.on("close", () => {
    exited = true;
    exitResolve();
    if (headAt || body) fail("format");
    else if (!closed) fail("transport");
    body = undefined;
    headAt = bodyAt = 0;
    header = Buffer.alloc(0);
  });
  return {
    close,
    get spawned() {
      return child.pid !== undefined;
    },
    get closed() {
      return closed;
    },
    stats: () =>
      Object.freeze({
        ordinaryPending: ordinary,
        stopPending: stops,
        processExited: exited,
        stderrBytes,
        receiveBufferBytes: header.length + (body?.length ?? 0),
        writeBufferBytes: child.stdin.writableLength,
      }),
    request(method, args = {}, options = {}) {
      if (closed)
        return Promise.reject(failure ?? new MultiplexProcessError("closed"));
      const stop = method === "stop";
      if ((stop ? stops : ordinary) >= (stop ? 32 : 32))
        return Promise.reject(new MultiplexProcessError("busy"));
      if (options.signal?.aborted)
        return Promise.reject(new MultiplexProcessError("aborted"));
      const ms = options.timeoutMs ?? 30000;
      if (!Number.isSafeInteger(ms) || ms < 1 || ms > 300000)
        return Promise.reject(new MultiplexProcessError("input"));
      if (id === Number.MAX_SAFE_INTEGER) {
        fail("capacity");
        return Promise.reject(failure);
      }
      return new Promise((resolve, reject) => {
        const n = ++id,
          abort = () => fail("aborted"),
          timer = setTimeout(() => fail("deadline"), ms);
        pending.set(n, {
          resolve,
          reject,
          timer,
          expires: performance.now() + ms,
          stop,
          signal: options.signal,
          abort,
        });
        stop ? stops++ : ordinary++;
        options.signal?.addEventListener("abort", abort, { once: true });
        try {
          write({ id: n, method, args }, stop);
        } catch (e) {
          finish(n, e);
          if (e.code !== "busy") fail("transport");
        }
        if (options.signal?.aborted) abort();
      });
    },
  };
}
