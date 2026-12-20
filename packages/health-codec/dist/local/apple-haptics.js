// src/integrations/apple-haptics/native-client.ts
import { stringifyAppleJson } from "../files/ahap-json.js";
import {
  reserveHapticLease,
  markHapticLeaseUnconfirmed
} from "./haptics-owner.js";
import { readAhap, writeAhap } from "../files/ahap.js";

// src/local/haptics-request.ts
function assertHapticsSignal(value, error) {
  if (value === void 0) return;
  const s = value;
  if (!s || typeof s.aborted !== "boolean" || typeof s.addEventListener !== "function" || typeof s.removeEventListener !== "function")
    throw error();
}

// src/integrations/apple-haptics/native-types.ts
var AppleHapticsError = class extends Error {
  constructor(code, native) {
    super(`Apple haptics ${code}`);
    this.code = code;
    this.native = native;
    this.name = "AppleHapticsError";
  }
  code;
  native;
};

// src/integrations/apple-haptics/native-client.ts
function appleHapticsFields(value, allowed) {
  if (!value || typeof value !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(value)))
    throw new AppleHapticsError("input");
  const result = /* @__PURE__ */ Object.create(null);
  for (const k of Reflect.ownKeys(value)) {
    if (typeof k !== "string" || !allowed.includes(k)) throw new AppleHapticsError("input");
    const d = Object.getOwnPropertyDescriptor(value, k);
    if (!("value" in d) || !d.enumerable) throw new AppleHapticsError("input");
    result[k] = d.value;
  }
  return result;
}
async function connectAppleHaptics(input, signal) {
  const o = appleHapticsFields(input, [
    "bridge",
    "engine",
    "requestTimeoutMs",
    "closeTimeoutMs",
    "signal",
    "onEvent",
    "onCallbackError"
  ]);
  const bridge = input.bridge;
  if (!bridge || typeof bridge.request !== "function" || typeof bridge.subscribe !== "function")
    throw new AppleHapticsError("input");
  const budget = (v, d) => {
    const n = v ?? d;
    if (!Number.isSafeInteger(n) || Number(n) < 1 || Number(n) > 6e4)
      throw new AppleHapticsError("input");
    return Number(n);
  };
  const requestMs = budget(o.requestTimeoutMs, 5e3), closeMs = budget(o.closeTimeoutMs, 2e3);
  const engine = appleHapticsFields(o.engine ?? {}, [
    "playsHapticsOnly",
    "playsAudioOnly",
    "autoShutdown",
    "mutedForAudio",
    "mutedForHaptics"
  ]);
  if (Object.values(engine).some((v) => typeof v !== "boolean") || engine.playsAudioOnly && engine.playsHapticsOnly)
    throw new AppleHapticsError("input");
  for (const k of ["onEvent", "onCallbackError"])
    if (o[k] !== void 0 && typeof o[k] !== "function") throw new AppleHapticsError("input");
  const signals = [input.signal, signal].filter(
    (s) => s !== void 0
  );
  for (const s of signals) assertHapticsSignal(s, () => new AppleHapticsError("input"));
  if (signals.some((s) => s.aborted)) throw new AppleHapticsError("aborted");
  const onEvent = input.onEvent, onCallbackError = input.onCallbackError;
  const release = reserveHapticLease(bridge, () => new AppleHapticsError("busy"));
  let closed = false, opening = true, opened, sessionId, closing, closeResult, detach, closeAck = false, uncertainOpen = false, cleanupFailed = false;
  const pending = /* @__PURE__ */ new Set(), waiters = /* @__PURE__ */ new Set();
  const maybeRelease = () => {
    if (closed && !cleanupFailed && !opening && pending.size === 0 && (!opened && !uncertainOpen || closeAck))
      release();
  };
  const track = (method, request) => {
    const token = {};
    pending.add(token);
    let native;
    try {
      native = Promise.resolve(bridge.request(method, request));
    } catch (e) {
      native = Promise.reject(e);
    }
    const done = () => {
      pending.delete(token);
      maybeRelease();
    };
    void native.then(done, done);
    return native;
  };
  const wait = (p, ms, s, cleanup = false) => new Promise((resolve, reject) => {
    let finished = false;
    const finish = (e, v) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      s?.removeEventListener("abort", abort);
      waiters.delete(cancel);
      e ? reject(e) : resolve(v);
    };
    const cancel = () => finish(new AppleHapticsError("closed")), abort = () => {
      finish(new AppleHapticsError("aborted"));
      void close();
    };
    const timer = setTimeout(() => {
      finish(new AppleHapticsError("deadline"));
      if (!cleanup) void close();
    }, ms);
    if (!cleanup) waiters.add(cancel);
    s?.addEventListener("abort", abort, { once: true });
    if (s?.aborted) abort();
    void p.then(
      (v) => finish(void 0, v),
      (e) => finish(e instanceof AppleHapticsError ? e : new AppleHapticsError("native", e))
    );
  });
  let closeNativeRequest;
  const validClose = (v) => {
    try {
      const fields = appleHapticsFields(v, [
        "session",
        "stopped",
        "errors",
        "playersReleased",
        "audioReleased",
        "audioRequested"
      ]);
      return fields.session === sessionId && typeof fields.stopped === "boolean" && Array.isArray(fields.errors) && [
        fields.playersReleased,
        fields.audioReleased,
        fields.audioRequested
      ].every((n) => Number.isSafeInteger(n) && Number(n) >= 0);
    } catch {
      return false;
    }
  };
  const closeAccepted = (v) => {
    try {
      return validClose(v) && v.stopped === true && v.errors.length === 0 && v.audioReleased === v.audioRequested;
    } catch {
      return false;
    }
  };
  const nativeClose = async () => {
    if (!opened) return uncertainOpen ? "failed" : "not-opened";
    const p = closeNativeRequest ?? (closeNativeRequest = Promise.resolve().then(
      () => track("close", { session: sessionId })
    ));
    void p.then(
      (v) => {
        if (closeAccepted(v)) {
          closeAck = true;
          maybeRelease();
        }
      },
      () => {
      }
    );
    try {
      const v = await wait(p, closeMs, void 0, true);
      if (!validClose(v)) throw new AppleHapticsError("protocol");
      return v;
    } catch (e) {
      return e instanceof AppleHapticsError && e.code === "deadline" ? "deadline" : "failed";
    }
  };
  function close() {
    if (closing) return closing;
    closed = true;
    let resolve;
    closing = new Promise((r) => {
      resolve = r;
    });
    for (const s of signals) s.removeEventListener("abort", abortLifecycle);
    for (const cancel of [...waiters]) cancel();
    try {
      detach?.();
    } catch (e) {
      cleanupFailed = true;
      callbackError(e);
    }
    detach = void 0;
    void (async () => {
      const native = await nativeClose();
      closeResult = Object.freeze({
        forced: cleanupFailed || opening || pending.size > 0 || native === "failed" || native === "deadline" || typeof native === "object" && !closeAccepted(native) || uncertainOpen && !closeAck,
        pendingRequests: pending.size,
        native
      });
      if (closeResult.forced) markHapticLeaseUnconfirmed(bridge);
      maybeRelease();
      resolve(closeResult);
    })();
    return closing;
  }
  const abortLifecycle = () => {
    void close();
  };
  const callbackError = (e) => {
    try {
      void Promise.resolve(onCallbackError?.(e)).catch(() => {
      });
    } catch {
    }
  };
  try {
    for (const s of signals)
      s.addEventListener("abort", abortLifecycle, { once: true });
    uncertainOpen = true;
    const nativeOpen = track("open", engine);
    const accepted = nativeOpen.then(async (value) => {
      if (value && typeof value.session === "string" && value.session) {
        opened = value;
        sessionId = value.session;
      }
      if (!value || typeof value.session !== "string" || !value.session || !Number.isSafeInteger(value.generation) || !value.capabilities || typeof value.capabilities.supportsHaptics !== "boolean" || (value.capabilities.scope === "device" ? typeof value.capabilities.supportsAudio !== "boolean" : value.capabilities.scope !== "controller-locality" || value.capabilities.supportsAudio !== "unknown"))
        throw new AppleHapticsError("protocol");
      uncertainOpen = false;
      opened = value;
      opening = false;
      if (closed) {
        await nativeClose();
        maybeRelease();
        throw new AppleHapticsError("closed");
      }
      return value;
    }).catch(async (e) => {
      opening = false;
      if (closed && opened && !closeAck) await nativeClose();
      maybeRelease();
      throw e;
    });
    await wait(accepted, requestMs, signal);
    opening = false;
    if (closed || signals.some((s) => s.aborted)) throw new AppleHapticsError("aborted");
    detach = bridge.subscribe((event) => {
      if (!closed && event.session === sessionId) {
        if (event.kind === "closed") void close();
        try {
          void Promise.resolve(onEvent?.(event)).catch(callbackError);
        } catch (e) {
          callbackError(e);
        }
      }
    });
    if (typeof detach !== "function") throw new AppleHapticsError("protocol");
    if (closed) {
      detach();
      detach = void 0;
      throw new AppleHapticsError("closed");
    }
  } catch (e) {
    await close();
    maybeRelease();
    throw e;
  }
  const invoke = async (method, request, s) => {
    assertHapticsSignal(s, () => new AppleHapticsError("input"));
    if (closed) throw new AppleHapticsError("closed");
    if (s?.aborted) throw new AppleHapticsError("aborted");
    if (pending.size) throw new AppleHapticsError("busy");
    const allowed = {
      play: ["player", "generation", "atTime"],
      stop: ["player", "generation", "atTime"],
      pause: ["player", "generation", "atTime"],
      resume: ["player", "generation", "atTime"],
      seek: ["player", "generation", "offset"],
      configure: [
        "player",
        "generation",
        "loopEnabled",
        "loopEnd",
        "playbackRate",
        "muted"
      ],
      sendParameters: ["player", "generation", "atTime", "parameters"],
      scheduleCurve: ["player", "generation", "atTime", "curve"],
      releasePlayer: ["player", "generation"],
      registerAudio: ["name", "loopEnabled", "useVolumeEnvelope"],
      unregisterAudio: ["resource"],
      parameterAttributes: ["id"],
      snapshot: []
    };
    if (!Object.hasOwn(allowed, method)) throw new AppleHapticsError("input");
    const acceptsPlayer = allowed[method].includes("player");
    const fields = appleHapticsFields(
      request,
      acceptsPlayer ? [...allowed[method], "session", "duration"] : allowed[method]
    );
    if (acceptsPlayer) {
      if (Object.hasOwn(fields, "session") && fields.session !== sessionId)
        throw new AppleHapticsError("input");
      if (Object.hasOwn(fields, "duration") && (typeof fields.duration !== "number" || !Number.isFinite(fields.duration) || fields.duration < 0))
        throw new AppleHapticsError("input");
      delete fields.session;
      delete fields.duration;
    }
    const snapshot = JSON.parse(
      stringifyAppleJson(
        fields,
        { maxBytes: 1048576, maxValues: 5e4, maxDepth: 16 },
        () => new AppleHapticsError("input")
      )
    );
    return wait(
      track(method, {
        ...snapshot,
        session: sessionId
      }),
      requestMs,
      s
    );
  };
  const connection = {
    api: Object.freeze({ bridge, opened }),
    get closed() {
      return closed;
    },
    get closeResult() {
      return closeResult;
    },
    profile: () => opened,
    async prepare(request, s) {
      assertHapticsSignal(s, () => new AppleHapticsError("input"));
      if (closed) throw new AppleHapticsError("closed");
      if (s?.aborted) throw new AppleHapticsError("aborted");
      if (pending.size) throw new AppleHapticsError("busy");
      const fields = appleHapticsFields(request, ["ahap"]);
      const ahap = typeof fields.ahap === "string" ? readAhap(fields.ahap).rawText : writeAhap(fields.ahap);
      return wait(
        track("prepare", { session: sessionId, ahap }),
        requestMs,
        s
      );
    },
    command: invoke,
    play: (r, s) => invoke("play", r, s),
    stop: (r, s) => invoke("stop", r, s),
    close
  };
  return Object.freeze(connection);
}

// src/integrations/apple-haptics/device.ts
import { healthAction, healthReady, healthReading } from "../api/index.js";
function appleHapticsDevice(options) {
  let active, lastClose, starting = false;
  const context = (c) => c.session;
  return Object.freeze({
    id: "apple-haptics",
    transport: "apple-core-haptics",
    api: Object.freeze({
      connection() {
        if (!active || active.closed) throw new AppleHapticsError("closed");
        return active;
      },
      get lastCloseResult() {
        return lastClose;
      }
    }),
    async setup(input, c) {
      appleHapticsFields(input, []);
      if (starting || active && !active.closed) throw new AppleHapticsError("busy");
      starting = true;
      try {
        active = await connectAppleHaptics(options, c.signal);
        return healthReady(active);
      } catch (e) {
        if (e instanceof AppleHapticsError && e.code === "unavailable")
          return healthAction({
            kind: "bridge",
            description: "Install the optional HealthCodecAppleHaptics Swift package in the Apple host,attach its WebKit bridge to an allowed app origin,and provide createWebKitCoreHapticsBridge(window). No Apple backend is loaded by this core import."
          });
        throw e;
      } finally {
        starting = false;
      }
    },
    async disconnect(c) {
      lastClose = await c.session.close();
      if (active === c.session) active = void 0;
    },
    async getProfile(request, c) {
      appleHapticsFields(request ?? {}, []);
      if (c.signal.aborted) throw new AppleHapticsError("aborted");
      return healthReading(c.session.profile(), c.session.api.opened);
    },
    commands: Object.freeze({
      prepare: (r, c) => context(c).prepare(r, c.signal),
      play: (r, c) => context(c).play(r, c.signal),
      stop: (r, c) => context(c).stop(r, c.signal),
      pause: (r, c) => context(c).command("pause", r, c.signal),
      resume: (r, c) => context(c).command("resume", r, c.signal),
      seek: (r, c) => context(c).command("seek", r, c.signal),
      configure: (r, c) => context(c).command("configure", r, c.signal),
      sendParameters: (r, c) => context(c).command("sendParameters", r, c.signal),
      scheduleCurve: (r, c) => context(c).command("scheduleCurve", r, c.signal),
      releasePlayer: (r, c) => context(c).command("releasePlayer", r, c.signal),
      snapshot: (r, c) => context(c).command("snapshot", r ?? {}, c.signal)
    })
  });
}

// src/integrations/apple-haptics/webkit.ts
var cache = /* @__PURE__ */ new WeakMap();
function createWebKitCoreHapticsBridge(host) {
  const handler = host?.webkit?.messageHandlers?.healthCodecCoreHaptics;
  if (!handler || typeof handler.postMessage !== "function" || typeof host.addEventListener !== "function" || typeof host.removeEventListener !== "function")
    throw new AppleHapticsError("unavailable");
  const existing = cache.get(handler);
  if (existing) return existing;
  const bridge = Object.freeze({
    async request(method, request) {
      let raw;
      try {
        raw = await handler.postMessage({ method, request });
      } catch (e) {
        throw new AppleHapticsError("native", e);
      }
      if (!raw || typeof raw !== "object" || typeof raw.ok !== "boolean")
        throw new AppleHapticsError("protocol");
      const reply = raw;
      if (!reply.ok) throw new AppleHapticsError("native", reply.error);
      return reply.value;
    },
    subscribe(callback) {
      const listener = (event) => {
        const d = event.detail;
        if (d && typeof d === "object" && ["completed", "stopped", "reset", "closed"].includes(d.kind) && typeof d.session === "string" && Number.isSafeInteger(d.generation) && Number.isSafeInteger(d.sequence))
          callback(d);
      };
      host.addEventListener("health-codec-core-haptics", listener);
      let detached = false;
      return () => {
        if (!detached) {
          detached = true;
          host.removeEventListener("health-codec-core-haptics", listener);
        }
      };
    }
  });
  cache.set(handler, bridge);
  return bridge;
}
export {
  AppleHapticsError,
  appleHapticsDevice,
  connectAppleHaptics,
  createWebKitCoreHapticsBridge
};
