// src/integrations/capacitor-haptics/device.ts
import { healthReady, healthReading, healthAction } from "../api/index.js";

// src/local/haptics-request.ts
function hapticsFields(input, keys, error) {
  if (!input || typeof input !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(input)))
    throw error();
  const out = /* @__PURE__ */ Object.create(null);
  for (const key of Reflect.ownKeys(input)) {
    const d = Object.getOwnPropertyDescriptor(input, key);
    if (typeof key !== "string" || !keys.includes(key) || !d.enumerable || !("value" in d))
      throw error();
    out[key] = d.value;
  }
  return out;
}

// src/integrations/capacitor-haptics/client.ts
import {
  reserveHapticLease,
  markHapticLeaseUnconfirmed
} from "./haptics-owner.js";

// src/integrations/capacitor-haptics/types.ts
var CapacitorHapticsError = class extends Error {
  constructor(code, cause) {
    super("Capacitor haptics " + code, { cause });
    this.code = code;
    this.name = "CapacitorHapticsError";
  }
  code;
};

// src/integrations/capacitor-haptics/client.ts
var capacitorHapticsFields = (v, keys) => hapticsFields(v, keys, () => new CapacitorHapticsError("input"));
var methods = Object.freeze([
  "impact",
  "notification",
  "vibrate",
  "selectionStart",
  "selectionChanged",
  "selectionEnd"
]);
var integer = (v, min, max) => {
  if (typeof v !== "number" || !Number.isSafeInteger(v) || v < min || v > max)
    throw new CapacitorHapticsError("input");
  return v;
};
function capacitorHapticsOptions(input) {
  const o = capacitorHapticsFields(input, [
    "plugin",
    "loadPlugin",
    "platform",
    "targetUserId",
    "connectionId",
    "maxDurationMs",
    "operationTimeoutMs",
    "closeTimeoutMs",
    "minOutputIntervalMs",
    "lifecycle"
  ]);
  for (const k of ["targetUserId", "connectionId"])
    if (typeof o[k] !== "string" || !o[k].length || o[k].length > 1024)
      throw new CapacitorHapticsError("input");
  if (o.plugin !== void 0 && o.loadPlugin !== void 0 || o.loadPlugin !== void 0 && typeof o.loadPlugin !== "function" || o.platform !== void 0 && (typeof o.platform !== "string" || o.platform.length > 128))
    throw new CapacitorHapticsError("input");
  if (o.lifecycle !== void 0) {
    const l = capacitorHapticsFields(o.lifecycle, ["document", "events"]);
    for (const v of [l.document, l.events])
      if (v !== void 0 && (!v || typeof v.addEventListener !== "function" || typeof v.removeEventListener !== "function"))
        throw new CapacitorHapticsError("input");
  }
  return Object.freeze({
    ...o,
    maxDurationMs: integer(o.maxDurationMs ?? 5e3, 1, 6e4),
    operationTimeoutMs: integer(o.operationTimeoutMs ?? 5e3, 1, 6e4),
    closeTimeoutMs: integer(o.closeTimeoutMs ?? 1e3, 1, 1e4),
    minOutputIntervalMs: integer(o.minOutputIntervalMs ?? 0, 0, 6e4)
  });
}
async function load(fn, ms, signal) {
  if (signal?.aborted) throw new CapacitorHapticsError("aborted");
  let timer, abort = () => {
  };
  try {
    return await Promise.race([
      Promise.resolve().then(() => {
        if (signal?.aborted) throw new CapacitorHapticsError("aborted");
        return fn();
      }),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new CapacitorHapticsError("deadline")), ms);
        abort = () => reject(new CapacitorHapticsError("aborted"));
        signal?.addEventListener("abort", abort, { once: true });
        if (signal?.aborted) abort();
      })
    ]);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
}
async function connectCapacitorHaptics(input, life) {
  const o = capacitorHapticsOptions(input);
  if (life?.aborted) throw new CapacitorHapticsError("aborted");
  const plugin = o.plugin ?? (o.loadPlugin ? (await load(o.loadPlugin, o.operationTimeoutMs, life))?.Haptics : void 0);
  if (life?.aborted) throw new CapacitorHapticsError("aborted");
  if (!plugin) throw new CapacitorHapticsError("unavailable");
  const calls = /* @__PURE__ */ Object.create(null);
  for (const m of methods) {
    const fn = plugin[m];
    if (typeof fn !== "function") throw new CapacitorHapticsError("unsupported");
    calls[m] = (arg) => m === "impact" || m === "notification" || m === "vibrate" ? fn.call(plugin, arg) : fn.call(plugin);
  }
  const release = reserveHapticLease(plugin, () => new CapacitorHapticsError("busy"));
  const lifecycle = o.lifecycle ?? {
    ...typeof document === "undefined" ? {} : { document },
    ...typeof window === "undefined" ? {} : { events: window }
  };
  const source = Object.freeze({
    transport: "capacitor-haptics",
    targetUserId: o.targetUserId,
    connectionId: o.connectionId,
    platform: o.platform ?? "unknown"
  });
  let closed = false, closing, closeResult, selection = "inactive", selectionMayBeActive = false, outputIssued = false, selectionEndStatus = "not-needed", selectionEndRaw, cleanupStarted = false, cleanupDone = false, cleanupFailed = false, leaseReleased = false, lastOutput = -Infinity;
  const pending = /* @__PURE__ */ new Set(), waiters = /* @__PURE__ */ new Set();
  let closeResolve, closeTimer;
  function check() {
    if (closed) throw new CapacitorHapticsError("closed");
  }
  function current() {
    check();
    if (lifecycle.document && lifecycle.document.visibilityState !== "visible") {
      void close();
      throw new CapacitorHapticsError("unavailable");
    }
  }
  function releaseIfDone() {
    if (closed && cleanupDone && pending.size === 0 && !selectionMayBeActive && !cleanupFailed && !leaseReleased) {
      leaseReleased = true;
      release();
    }
  }
  function finishClose() {
    if (!closeResult) {
      clearTimeout(closeTimer);
      closeResult = Object.freeze({
        forced: cleanupFailed || pending.size > 0 || selectionEndStatus === "pending" || selectionEndStatus === "failed",
        pendingRequests: pending.size,
        selectionEnd: selectionEndStatus,
        ...selectionEndStatus === "resolved" ? { selectionEndRaw } : {},
        outputStop: outputIssued ? "unsupported" : "not-requested"
      });
      if (closeResult.forced) markHapticLeaseUnconfirmed(plugin);
      closeResolve(closeResult);
    }
    releaseIfDone();
  }
  function native(method, arg) {
    const token = {};
    pending.add(token);
    let p;
    try {
      const r = calls[method](arg);
      if (!r || typeof r.then !== "function") throw new CapacitorHapticsError("native");
      p = Promise.resolve(r);
    } catch (e) {
      pending.delete(token);
      throw e;
    }
    return p.then(
      (raw) => {
        if (method === "selectionStart") selection = "active";
        else if (method === "selectionEnd") {
          selectionMayBeActive = false;
          selection = "inactive";
          if (closed) {
            selectionEndStatus = "resolved";
            selectionEndRaw = raw;
          }
        }
        pending.delete(token);
        if (closed) drain();
        return raw;
      },
      (e) => {
        if (method.startsWith("selection")) selection = "uncertain";
        pending.delete(token);
        if (closed) drain();
        throw e;
      }
    );
  }
  function drain() {
    if (!closed || pending.size || cleanupStarted) return;
    cleanupStarted = true;
    if (!selectionMayBeActive) {
      if (selectionEndStatus === "pending") selectionEndStatus = "not-needed";
      cleanupDone = true;
      finishClose();
      return;
    }
    selectionEndStatus = "pending";
    selection = "ending";
    let p;
    try {
      p = native("selectionEnd");
    } catch {
      selectionEndStatus = "failed";
      selection = "uncertain";
      cleanupDone = true;
      finishClose();
      return;
    }
    void p.then(
      (raw) => {
        selectionEndRaw = raw;
        selectionMayBeActive = false;
        selection = "inactive";
        selectionEndStatus = "resolved";
        cleanupDone = true;
        finishClose();
      },
      () => {
        selection = "uncertain";
        selectionEndStatus = "failed";
        cleanupDone = true;
        finishClose();
      }
    );
  }
  function close() {
    if (closing) return closing;
    closing = new Promise((r) => closeResolve = r);
    closed = true;
    if (selectionMayBeActive) selectionEndStatus = "pending";
    try {
      lifecycle.document?.removeEventListener("visibilitychange", visibility);
      lifecycle.events?.removeEventListener("pagehide", ended);
      life?.removeEventListener("abort", ended);
    } catch {
      cleanupFailed = true;
    }
    for (const cancel of [...waiters]) cancel();
    closeTimer = setTimeout(finishClose, o.closeTimeoutMs);
    drain();
    return closing;
  }
  function ended() {
    void close();
  }
  function visibility() {
    if (lifecycle.document?.visibilityState !== "visible") ended();
  }
  function wait(p, signal) {
    return new Promise((resolve, reject) => {
      let done = false, timer;
      const finish = (e, v) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        waiters.delete(cancel);
        signal?.removeEventListener("abort", abort);
        if (e) reject(e);
        else resolve(v);
      };
      const cancel = () => finish(new CapacitorHapticsError("closed")), abort = () => {
        finish(new CapacitorHapticsError("aborted"));
        void close();
      };
      timer = setTimeout(() => {
        finish(new CapacitorHapticsError("deadline"));
        void close();
      }, o.operationTimeoutMs);
      waiters.add(cancel);
      signal?.addEventListener("abort", abort, { once: true });
      if (closed) cancel();
      else if (signal?.aborted) abort();
      void p.then(
        (v) => finish(void 0, v),
        (e) => finish(e)
      );
    });
  }
  async function invoke(method, request, signal) {
    current();
    if (signal?.aborted) throw new CapacitorHapticsError("aborted");
    if (pending.size || waiters.size) throw new CapacitorHapticsError("busy");
    const output = method === "impact" || method === "notification" || method === "vibrate" || method === "selectionChanged";
    if (method === "selectionStart" && selectionMayBeActive)
      throw new CapacitorHapticsError("busy");
    if (method === "selectionChanged" && selection !== "active")
      throw new CapacitorHapticsError("selection-required");
    if (output) {
      const now = performance.now();
      if (now - lastOutput < o.minOutputIntervalMs) throw new CapacitorHapticsError("busy");
      lastOutput = now;
      outputIssued = true;
    }
    if (method === "selectionStart") {
      selectionMayBeActive = true;
      selection = "starting";
    } else if (method === "selectionEnd") selection = "ending";
    let p;
    try {
      p = native(method, request?.options);
    } catch (e) {
      if (method === "selectionStart" || method === "selectionEnd")
        selection = "uncertain";
      void close();
      throw e instanceof CapacitorHapticsError ? e : new CapacitorHapticsError("native", e);
    }
    try {
      const raw = await wait(p, signal);
      return Object.freeze({
        operation: method,
        source,
        outcome: "resolved",
        ...request === void 0 ? {} : { request },
        raw
      });
    } catch (e) {
      void close();
      throw e instanceof CapacitorHapticsError ? e : new CapacitorHapticsError("native", e);
    }
  }
  try {
    if (lifecycle.document && lifecycle.document.visibilityState !== "visible")
      throw new CapacitorHapticsError("unavailable");
    lifecycle.document?.addEventListener("visibilitychange", visibility);
    lifecycle.events?.addEventListener("pagehide", ended);
    life?.addEventListener("abort", ended, { once: true });
    if (life?.aborted) throw new CapacitorHapticsError("aborted");
  } catch (e) {
    void close();
    throw e;
  }
  return Object.freeze({
    source,
    api: Object.freeze({ plugin }),
    get closed() {
      return closed;
    },
    get closeResult() {
      return closeResult;
    },
    profile() {
      current();
      return Object.freeze({
        source,
        auditedPluginVersion: "8.0.2",
        methods,
        capabilities: Object.freeze({
          physicalStop: false,
          hardwareAvailable: "unknown",
          durationCompletion: false,
          selectionEndIsPhysicalStop: false
        }),
        selection,
        limits: Object.freeze({
          maxDurationMs: o.maxDurationMs,
          operationTimeoutMs: o.operationTimeoutMs,
          closeTimeoutMs: o.closeTimeoutMs,
          minOutputIntervalMs: o.minOutputIntervalMs,
          maxConcurrentCalls: 1
        })
      });
    },
    async play(input2, signal) {
      const r = capacitorHapticsFields(input2, ["kind", "options"]);
      if (!["impact", "notification", "vibrate"].includes(r.kind))
        return Promise.reject(new CapacitorHapticsError("input"));
      let options;
      if (r.options !== void 0) {
        const key = r.kind === "impact" ? "style" : r.kind === "notification" ? "type" : "duration";
        options = capacitorHapticsFields(r.options, [key]);
        if (r.kind === "impact" && !["HEAVY", "MEDIUM", "LIGHT"].includes(options.style) || r.kind === "notification" && !["SUCCESS", "WARNING", "ERROR"].includes(options.type))
          return Promise.reject(new CapacitorHapticsError("input"));
        if (r.kind === "vibrate") integer(options.duration, 1, o.maxDurationMs);
        options = Object.freeze({ ...options });
      }
      if (r.kind === "vibrate" && options === void 0 && 300 > o.maxDurationMs)
        return Promise.reject(new CapacitorHapticsError("input"));
      const request = Object.freeze({
        kind: r.kind,
        ...options === void 0 ? {} : { options }
      });
      return invoke(r.kind, request, signal);
    },
    selectionStart: (signal) => invoke("selectionStart", void 0, signal),
    selectionChanged: (signal) => invoke("selectionChanged", void 0, signal),
    selectionEnd: (signal) => invoke("selectionEnd", void 0, signal),
    close,
    stats: () => Object.freeze({
      closed,
      pendingNativeRequests: pending.size,
      pendingWaiters: waiters.size,
      selection,
      outputIssued,
      leaseReleased,
      selectionEnd: selectionEndStatus,
      ...selectionEndStatus === "resolved" ? { selectionEndRaw } : {}
    })
  });
}

// src/integrations/capacitor-haptics/device.ts
function capacitorHapticsDevice(input) {
  const options = capacitorHapticsOptions(input);
  let active, lastClose, starting = false;
  const connection = () => {
    if (!active || active.closed) throw new CapacitorHapticsError("closed");
    return active;
  };
  return Object.freeze({
    id: "capacitor-haptics",
    transport: "capacitor-haptics",
    api: Object.freeze({
      connection,
      get lastCloseResult() {
        return lastClose;
      }
    }),
    async setup(input2, context) {
      const setup = capacitorHapticsFields(input2, ["plugin"]);
      if (starting || active && !active.closed) throw new CapacitorHapticsError("busy");
      if (setup.plugin !== void 0 && (options.plugin !== void 0 || options.loadPlugin !== void 0))
        throw new CapacitorHapticsError("input");
      if (!options.plugin && !options.loadPlugin && !setup.plugin)
        return healthAction({
          kind: "bridge",
          description: "Install and sync @capacitor/haptics in the host app,then provide its Haptics object or a lazy loadPlugin provider. The library does not install/import a backend. The plugin has no physical-stop API;selectionEnd only ends selection state."
        });
      starting = true;
      try {
        active = await connectCapacitorHaptics(
          setup.plugin === void 0 ? options : {
            ...options,
            plugin: setup.plugin
          },
          context.signal
        );
        return healthReady(active);
      } catch (e) {
        if (e instanceof CapacitorHapticsError && e.code === "unavailable")
          return healthAction({
            kind: "native-permission",
            description: "Provide the host Capacitor Haptics plugin and a visible active app. Forward app-state loss through the lifecycle abort signal. No vibration is used to probe readiness."
          });
        throw e;
      } finally {
        starting = false;
      }
    },
    async disconnect(context) {
      lastClose = await context.session.close();
      if (active === context.session) active = void 0;
    },
    async getProfile(request, context) {
      capacitorHapticsFields(request ?? {}, []);
      if (context.signal.aborted) throw new CapacitorHapticsError("aborted");
      return healthReading(
        context.session.profile(),
        context.session.api.plugin
      );
    },
    commands: Object.freeze({
      play: (request, context) => context.session.play(request, context.signal),
      selectionStart: (request, context) => {
        capacitorHapticsFields(request ?? {}, []);
        return context.session.selectionStart(context.signal);
      },
      selectionChanged: (request, context) => {
        capacitorHapticsFields(request ?? {}, []);
        return context.session.selectionChanged(context.signal);
      },
      selectionEnd: (request, context) => {
        capacitorHapticsFields(request ?? {}, []);
        return context.session.selectionEnd(context.signal);
      }
    })
  });
}
export {
  CapacitorHapticsError,
  capacitorHapticsDevice,
  connectCapacitorHaptics
};
