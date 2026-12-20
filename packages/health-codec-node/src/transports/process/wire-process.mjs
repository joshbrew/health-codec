import { spawn } from "node:child_process";
import { tmpdir } from "node:os";
import { encodeHealthWire, decodeHealthWire } from "health-codec/rpc/wire";
import {
  trackNativeSession,
  untrackNativeSession,
} from "../../native/lifecycle.mjs";
/** One bounded request/response pipe using canonical health-wire v1 and its existing Python4-byte length framing. Native work stays in a killable child,not the application event loop. */
export function openWireProcess({
  executable,
  args,
  signal,
  timeoutMs = 90000,
  closeTimeoutMs = 2000,
  maxBytes = 4194304,
  Error: ErrorType,
  onExit,
  // An adapter with a stricter exit/ownership close contract can register that
  // owner instead. Other callers retain automatic pipe cleanup registration.
  registerCleanup = true,
}) {
  const child = spawn(executable, args, {
    cwd: tmpdir(),
    windowsHide: true,
    shell: false,
    stdio: ["pipe", "pipe", "pipe"],
  });
  let closed = false,
    exited = false,
    pending,
    id = 0,
    closing,
    finishedClose = false,
    failure,
    closeId,
    closeReceipt,
    lateId,
    stderrBytes = 0,
    header = Buffer.alloc(4),
    headAt = 0,
    body,
    bodyAt = 0;
  let exitResolve;
  const exit = new Promise((r) => (exitResolve = r));
  const finish = (error, value) => {
    if (!pending) return;
    const p = pending;
    pending = undefined;
    clearTimeout(p.timer);
    error ? p.reject(error) : p.resolve(value);
  };
  const write = (message) => {
    const bytes = encodeHealthWire(message, {
        maxBytes,
        maxNodes: 4096,
        maxDepth: 32,
      }),
      h = Buffer.alloc(4);
    h.writeUInt32LE(bytes.length);
    child.stdin.write(Buffer.concat([h, Buffer.from(bytes)]), (e) => {
      if (e && !closed) fail(new ErrorType("backend"));
    });
  };
  const close = () => {
    if (closing) return closing;
    closed = true;
    signal?.removeEventListener("abort", abort);
    lateId = pending?.id;
    finish(failure ?? new ErrorType("closed"));
    closing = (async () => {
      let forced = false,
        timer;
      const elapsed = new Promise((resolve) => {
        timer = setTimeout(() => {
          forced = true;
          child.kill("SIGKILL");
          resolve();
        }, closeTimeoutMs);
      });
      if (!exited && !closeReceipt) {
        try {
          closeId = ++id;
          write({ id: closeId, method: "close" });
          child.stdin.end();
        } catch {
          forced = true;
          child.kill("SIGKILL");
        }
      }
      await Promise.race([exit, elapsed]);
      clearTimeout(timer);
      finishedClose = true;
      header = Buffer.alloc(0);
      body = undefined;
      headAt = bodyAt = 0;
      return {
        ...(closeReceipt ?? {}),
        forced: forced || !closeReceipt || closeReceipt?.forced === true,
        processExited: exited,
      };
    })();
    return closing;
  };
  const fail = (e) => {
    failure ??= e;
    finish(failure);
    void close();
  };
  const abort = () => fail(new ErrorType("aborted"));
  const request = (method, args = {}) => {
    if (closed) return Promise.reject(failure ?? new ErrorType("closed"));
    if (pending) return Promise.reject(new ErrorType("busy"));
    return new Promise((resolve, reject) => {
      const n = ++id,
        timer = setTimeout(() => fail(new ErrorType("deadline")), timeoutMs);
      pending = { id: n, timer, resolve, reject };
      try {
        write({ id: n, method, args });
      } catch {
        fail(new ErrorType("format"));
      }
    });
  };
  const receive = (value) => {
    if (value?.type === "failed") {
      if (
        value.cleanup &&
        typeof value.cleanup === "object" &&
        !Array.isArray(value.cleanup)
      )
        closeReceipt = value.cleanup;
      const code = value.error?.code;
      fail(
        new ErrorType(
          [
            "input",
            "format",
            "metadata",
            "sequence",
            "unsupported",
            "ownership",
            "backend-missing",
            "backend-version",
            "device",
            "capacity",
            "deadline",
            "busy",
          ].includes(code)
            ? code
            : "backend",
          Number.isInteger(value.error?.nativeStatus)
            ? value.error.nativeStatus
            : undefined,
        ),
      );
      return;
    }
    if (closeId !== undefined && value?.id === closeId) {
      closeReceipt = value.value;
      return;
    }
    if (closed && value?.id === lateId) return;
    if (!pending || value?.id !== pending.id) throw new ErrorType("format");
    finish(undefined, value.value);
  };
  child.stdout.on("data", (chunk) => {
    if (finishedClose) return;
    let at = 0;
    try {
      while (at < chunk.length) {
        if (!body) {
          const n = Math.min(4 - headAt, chunk.length - at);
          chunk.copy(header, headAt, at, at + n);
          headAt += n;
          at += n;
          if (headAt < 4) continue;
          const size = header.readUInt32LE();
          if (!size || size > maxBytes) throw new ErrorType("capacity");
          body = Buffer.alloc(size);
          bodyAt = 0;
        }
        const n = Math.min(body.length - bodyAt, chunk.length - at);
        chunk.copy(body, bodyAt, at, at + n);
        bodyAt += n;
        at += n;
        if (bodyAt === body.length) {
          const raw = body;
          body = undefined;
          headAt = 0;
          receive(
            decodeHealthWire(raw, { maxBytes, maxNodes: 4096, maxDepth: 32 }),
          );
        }
      }
    } catch (e) {
      fail(e instanceof ErrorType ? e : new ErrorType("format"));
    }
  });
  child.stderr.on("data", (chunk) => {
    stderrBytes += chunk.length;
  });
  child.stderr.on("error", () => {});
  const tracked = { close };
  if (registerCleanup) trackNativeSession(tracked);
  child.on("error", (e) => {
    if (!child.pid) {
      exited = true;
      if (registerCleanup) untrackNativeSession(tracked);
      onExit?.();
      exitResolve();
    }
    fail(new ErrorType(e.code === "ENOENT" ? "backend-missing" : "backend"));
  });
  child.on("close", (code, signal) => {
    exited = true;
    if (registerCleanup) untrackNativeSession(tracked);
    onExit?.({ code, signal });
    exitResolve();
    if (!closed) fail(new ErrorType("backend"));
  });
  for (const stream of [child.stdin, child.stdout])
    stream.on("error", () => {
      if (!closed) fail(new ErrorType("backend"));
    });
  signal?.addEventListener("abort", abort, { once: true });
  if (signal?.aborted) abort();
  return {
    request,
    close,
    get closed() {
      return closed;
    },
    get lastFailure() {
      return failure;
    },
    stats: () => ({
      pending: !!pending,
      stderrBytes,
      processExited: exited,
      receiveBufferBytes: header.byteLength + (body?.byteLength ?? 0),
    }),
  };
}
