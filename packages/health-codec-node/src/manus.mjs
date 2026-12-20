import { isAbsolute } from "node:path";
import {
  trackNativeSession,
  untrackNativeSession,
} from "./native/lifecycle.mjs";
import { encodeHealthWire, decodeHealthWire } from "health-codec/rpc/wire";
import {
  decodeManusNativeConnection,
  decodeManusNativeRecord,
  decodeManusNativeClose,
  decodeManusVibrationReceipt,
  decodeManusStopReceipt,
  decodeManusHapticsStatus,
  ManusHostCommandError,
} from "health-codec/local/manus";
import {
  openMultiplexWireProcess,
  MultiplexProcessError,
} from "./transports/process/multiplex-wire-process.mjs";
function fields(v, keys) {
  if (
    !v ||
    typeof v !== "object" ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(v))
  )
    throw new MultiplexProcessError("input");
  const out = Object.create(null);
  for (const k of Reflect.ownKeys(v)) {
    const d = Object.getOwnPropertyDescriptor(v, k);
    if (
      typeof k !== "string" ||
      !keys.includes(k) ||
      !d.enumerable ||
      !("value" in d)
    )
      throw new MultiplexProcessError("input");
    out[k] = d.value;
  }
  return out;
}
function integer(v, min, max) {
  if (!Number.isSafeInteger(v) || v < min || v > max)
    throw new MultiplexProcessError("input");
  return v;
}
function signal(v) {
  if (
    v !== undefined &&
    (!v ||
      typeof v.aborted !== "boolean" ||
      typeof v.addEventListener !== "function" ||
      typeof v.removeEventListener !== "function")
  )
    throw new MultiplexProcessError("input");
}
/** Inert host definition. The explicit executable is spawned only at open();no SDK/runtime download or shell. */
export function createManusProcessHost(options) {
  const o = fields(options, [
    "executable",
    "args",
    "sdk",
    "requestTimeoutMs",
    "closeTimeoutMs",
    "maxFrameBytes",
  ]);
  if (
    typeof o.executable !== "string" ||
    !isAbsolute(o.executable) ||
    o.executable.includes("\0")
  )
    throw new MultiplexProcessError("input");
  const args = o.args ?? [];
  if (
    !Array.isArray(args) ||
    args.length > 32 ||
    args.some(
      (v) => typeof v !== "string" || v.length > 4096 || v.includes("\0"),
    )
  )
    throw new MultiplexProcessError("input");
  const sdk = decodeHealthWire(
    encodeHealthWire(o.sdk, {
      maxBytes: 1048576,
      maxNodes: 4096,
      maxDepth: 32,
    }),
  );
  function clean(v) {
    if (Array.isArray(v)) {
      for (const x of v) clean(x);
    } else if (v && typeof v === "object") {
      if (![Object.prototype, null].includes(Object.getPrototypeOf(v)))
        throw new MultiplexProcessError("input");
      for (const k of Object.keys(v)) {
        if (v[k] === undefined) delete v[k];
        else clean(v[k]);
      }
    }
  }
  clean(sdk);
  if (
    !sdk ||
    typeof sdk !== "object" ||
    !["remote", "integrated"].includes(sdk.mode) ||
    typeof sdk.expectedSdkVersion !== "string" ||
    !sdk.expectedSdkVersion
  )
    throw new MultiplexProcessError("input");
  const timeout = integer(o.requestTimeoutMs ?? 30000, 1, 300000),
    closeTimeout = integer(o.closeTimeoutMs ?? 5000, 1, 30000),
    maxFrameBytes = integer(o.maxFrameBytes ?? 8388608, 131072, 67108864),
    lifetime = new AbortController();
  let pipe,
    started = false,
    closed = false,
    sessionId,
    closing,
    lastClose;
  const ensure = () => {
    if (closed || !sessionId || !pipe)
      throw new MultiplexProcessError("closed");
  };
  const scope = (id) => {
    ensure();
    if (id !== sessionId) throw new MultiplexProcessError("session");
  };
  async function request(method, args, context = {}) {
    signal(context.signal);
    try {
      return await pipe.request(method, args, {
        signal: context.signal,
        timeoutMs: context.timeoutMs ?? timeout,
      });
    } catch (e) {
      if (["busy", "superseded"].includes(e.code))
        throw new ManusHostCommandError(e.code);
      throw e;
    }
  }
  function close() {
    if (closing) return closing;
    closed = true;
    closing = Promise.resolve().then(async () => {
      if (!pipe) {
        untrackNativeSession(tracked);
        return {
          forced: false,
          initialized: false,
          callbacksDrained: true,
          disconnectAttempted: false,
          shutdownAttempted: false,
          physicalConfirmation: "not-reported",
        };
      }
      lastClose = await pipe.close();
      if (!pipe.spawned && lastClose.processExited)
        untrackNativeSession(tracked);
      if (!lastClose.native || lastClose.terminated || !lastClose.processExited)
        throw new MultiplexProcessError("source");
      const native = decodeManusNativeClose(lastClose.native);
      if (!native.forced) untrackNativeSession(tracked);
      return native;
    });
    lifetime.abort();
    return closing;
  }
  const tracked = { close };
  const haptics =
    sdk.haptics === undefined
      ? undefined
      : Object.freeze({
          async output(input, context) {
            scope(context.sessionId);
            const r = fields(input, ["gloveId", "holdMs", "powers"]);
            return decodeManusVibrationReceipt(
              await request(
                "output",
                {
                  sessionId,
                  intent: context.intent,
                  timeoutMs: context.timeoutMs,
                  request: r,
                },
                context,
              ),
            );
          },
          async stop(id, context) {
            scope(context.sessionId);
            return decodeManusStopReceipt(
              await request(
                "stop",
                { sessionId, gloveId: id, intent: context.intent },
                { timeoutMs: closeTimeout },
              ),
            );
          },
          async status(context) {
            scope(context.sessionId);
            return decodeManusHapticsStatus(
              await request(
                "status",
                { sessionId, timeoutMs: context.timeoutMs },
                context,
              ),
            );
          },
        });
  return Object.freeze({
    signal: lifetime.signal,
    ...(haptics ? { haptics } : {}),
    api: Object.freeze({
      processStats: () =>
        pipe?.stats() ??
        Object.freeze({
          ordinaryPending: 0,
          stopPending: 0,
          processExited: false,
          stderrBytes: 0,
          receiveBufferBytes: 0,
          writeBufferBytes: 0,
        }),
      get lastProcessClose() {
        return lastClose;
      },
    }),
    async open(abort) {
      signal(abort);
      if (abort?.aborted) throw new MultiplexProcessError("aborted");
      if (started || closed) throw new MultiplexProcessError("closed");
      started = true;
      trackNativeSession(tracked);
      try {
        pipe = openMultiplexWireProcess({
          executable: o.executable,
          args: [...args],
          closeTimeoutMs: closeTimeout,
          maxFrameBytes,
          onFailure: () => {
            closed = true;
            lifetime.abort();
          },
        });
        const opened = fields(
          await request(
            "open",
            { sdk, timeoutMs: timeout, wireMaxBytes: maxFrameBytes },
            { signal: abort, timeoutMs: timeout },
          ),
          ["connection", "streams", "haptics"],
        );
        const connection = decodeManusNativeConnection(opened.connection);
        if (closed || lifetime.signal.aborted)
          throw new MultiplexProcessError("closed");
        if (connection.sdkVersion !== sdk.expectedSdkVersion)
          throw new MultiplexProcessError("format");
        sessionId = connection.sessionId;
        return { ...opened, connection };
      } catch (e) {
        await close().catch(() => {});
        throw e;
      }
    },
    async read(abort) {
      ensure();
      const value = await request(
        "read",
        { sessionId, timeoutMs: timeout },
        { signal: abort, timeoutMs: timeout },
      );
      return value === null
        ? null
        : decodeManusNativeRecord(value, {
            maxBytes: 16777216,
            maxValues: 1000000,
            maxDepth: 64,
          }).data;
    },
    close,
  });
}
