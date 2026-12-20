// src/api/types.ts
var healthGetters = {
  lipids: "getLipids",
  force: "getForce",
  torque: "getTorque",
  imaging: "getImaging",
  sleep: "getSleep",
  heartRate: "getHeartRate",
  hrv: "getHrv",
  ppg: "getPpg",
  nirs: "getNirs",
  ecg: "getEcg",
  eeg: "getEeg",
  eog: "getEog",
  gaze: "getGaze",
  pupil: "getPupil",
  video: "getVideo",
  audio: "getAudio",
  emg: "getEmg",
  accelerometer: "getAccelerometer",
  gyroscope: "getGyroscope",
  magnetometer: "getMagnetometer",
  pressure: "getPressure",
  eda: "getEda",
  steps: "getSteps",
  activity: "getActivity",
  nutrition: "getNutrition",
  hydration: "getHydration",
  glucose: "getGlucose",
  weight: "getWeight",
  temperature: "getTemperature",
  oxygenSaturation: "getOxygenSaturation",
  bloodPressure: "getBloodPressure",
  respiration: "getRespiration",
  bodyComposition: "getBodyComposition",
  power: "getPower",
  speed: "getSpeed",
  cadence: "getCadence",
  events: "getEvents",
  profile: "getProfile",
  devices: "getDevices"
};

// src/api/remote.ts
import { HealthStartError } from "./index.js";
import { streamControls } from "./recording.js";
import { encodeHealthWire, decodeHealthWire } from "../rpc/wire.js";
import { HealthRpcError, HealthRpcAdmission } from "../rpc/types.js";
function reply(value) {
  const r = value;
  if (!r || typeof r.ok !== "boolean") throw new HealthRpcError("transport");
  if (!r.ok) throw new HealthRpcError(r.error.code);
  return r.value;
}
function signalOf(request) {
  const value = request && typeof request === "object" && "signal" in request ? request.signal : void 0;
  return value instanceof AbortSignal ? value : void 0;
}
function combinedSignal(signals) {
  const controller = new AbortController(), abort = () => controller.abort();
  for (const signal of signals) {
    signal.addEventListener("abort", abort, { once: true });
    if (signal.aborted) abort();
  }
  return {
    signal: signals.length ? controller.signal : void 0,
    close() {
      for (const signal of signals) signal.removeEventListener("abort", abort);
    }
  };
}
function settings(url, options, protocols) {
  const parsed = new URL(url);
  if (!protocols.includes(parsed.protocol) || parsed.username || parsed.password || parsed.search || parsed.hash || !options.token || options.token.length > 4096)
    throw new HealthRpcError("input");
  const timeout = options.timeoutMs ?? 35e3;
  if (!Number.isSafeInteger(timeout) || timeout < 100 || timeout > 33e4)
    throw new HealthRpcError("input");
  return { url: parsed, timeout };
}
function healthHttpTransport(url, options) {
  const { timeout } = settings(url, options, ["http:", "https:"]);
  let session, closed = false;
  const controllers = /* @__PURE__ */ new Set();
  const admission = new HealthRpcAdmission();
  let closingPromise;
  async function request(command, { signal } = {}) {
    if (closed || closingPromise && command.operation !== "close")
      throw new HealthRpcError("closed");
    const release = admission.acquire(command);
    const closing = command.operation === "close", controller = new AbortController(), abort = () => controller.abort();
    controllers.add(controller);
    signal?.addEventListener("abort", abort, { once: true });
    if (!closing)
      options.signal?.addEventListener("abort", abort, { once: true });
    const timer = setTimeout(abort, timeout);
    if (signal?.aborted || !closing && options.signal?.aborted) abort();
    try {
      const response = await fetch(url, {
        method: "POST",
        credentials: "omit",
        cache: "no-store",
        redirect: "error",
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${options.token}`,
          "Content-Type": "application/vnd.health-codec+json",
          ...session ? { "Health-Codec-Session": session } : {}
        },
        body: encodeHealthWire(command, { maxBytes: 65536 })
      });
      const reader = response.body?.getReader();
      if (!reader) throw new HealthRpcError("transport");
      const chunks = [];
      let size = 0;
      try {
        while (true) {
          const next = await reader.read();
          if (next.done) break;
          size += next.value.length;
          if (size > 8 * 1024 ** 2) throw new HealthRpcError("capacity");
          chunks.push(next.value);
        }
      } finally {
        await reader.cancel().catch(() => {
        });
        reader.releaseLock();
      }
      const bytes = new Uint8Array(size);
      let offset = 0;
      for (const chunk of chunks) {
        bytes.set(chunk, offset);
        offset += chunk.length;
      }
      const value = reply(decodeHealthWire(bytes));
      if (command.operation === "list") admission.learn(value);
      const id = response.headers.get("Health-Codec-Session");
      if (id) session = id;
      return value;
    } catch (error) {
      if (error instanceof HealthRpcError) throw error;
      throw new HealthRpcError(
        controller.signal.aborted ? "closed" : "transport"
      );
    } finally {
      clearTimeout(timer);
      controllers.delete(controller);
      release();
      signal?.removeEventListener("abort", abort);
      options.signal?.removeEventListener("abort", abort);
    }
  }
  return {
    request,
    close() {
      if (closingPromise) return closingPromise;
      if (closed) return Promise.resolve();
      return closingPromise = Promise.resolve().then(async () => {
        try {
          if (session) await request({ operation: "close" });
        } finally {
          closed = true;
          for (const c of controllers) c.abort();
        }
      });
    }
  };
}
function healthSocketTransport(url, options) {
  const { timeout } = settings(url, options, ["ws:", "wss:"]), socket = new WebSocket(url);
  socket.binaryType = "arraybuffer";
  let sequence = 0, closed = false;
  const pending = /* @__PURE__ */ new Map();
  const admission = new HealthRpcAdmission();
  const stop = () => {
    if (closed) return;
    closed = true;
    options.signal?.removeEventListener("abort", stop);
    socket.close();
    for (const p of pending.values()) {
      p.cleanup();
      p.reject(new HealthRpcError("closed"));
    }
    pending.clear();
  };
  const ready = new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new HealthRpcError("deadline"));
      stop();
    }, timeout);
    socket.addEventListener(
      "open",
      () => {
        clearTimeout(timer);
        resolve();
      },
      { once: true }
    );
    socket.addEventListener(
      "error",
      () => {
        clearTimeout(timer);
        reject(new HealthRpcError("transport"));
        stop();
      },
      { once: true }
    );
    socket.addEventListener(
      "close",
      () => {
        clearTimeout(timer);
        reject(new HealthRpcError("closed"));
        stop();
      },
      { once: true }
    );
  });
  void ready.catch(() => {
  });
  options.signal?.addEventListener("abort", stop, { once: true });
  if (options.signal?.aborted) stop();
  socket.addEventListener("message", (event) => {
    try {
      const envelope = decodeHealthWire(new Uint8Array(event.data), {
        maxBytes: 16 * 1024 ** 2
      });
      const p = pending.get(envelope.id);
      if (!p) throw new HealthRpcError("transport");
      pending.delete(envelope.id);
      p.cleanup();
      try {
        const value = reply(decodeHealthWire(envelope.bytes));
        if (p.command.operation === "list") admission.learn(value);
        p.resolve(value);
      } catch (error) {
        p.reject(error);
      }
    } catch {
      stop();
    }
  });
  return {
    async request(command, { signal } = {}) {
      await ready;
      if (closed || signal?.aborted) throw new HealthRpcError("closed");
      const lane = admission.lane(command);
      if (socket.bufferedAmount > (lane === "ordinary" ? 65536 : lane === "reserved" ? 131072 : 196608))
        throw new HealthRpcError("busy");
      const release = admission.acquire(command);
      const id = ++sequence;
      return new Promise((resolve, reject) => {
        const abort = () => stop(), timer = setTimeout(abort, timeout), cleanup = () => {
          clearTimeout(timer);
          release();
          signal?.removeEventListener("abort", abort);
        };
        signal?.addEventListener("abort", abort, { once: true });
        pending.set(id, { resolve, reject, cleanup, command });
        try {
          socket.send(
            encodeHealthWire(
              { id, command, ...id === 1 ? { token: options.token } : {} },
              { maxBytes: 65536 }
            )
          );
        } catch {
          stop();
        }
      });
    },
    async close() {
      options.signal?.removeEventListener("abort", stop);
      stop();
    }
  };
}
async function connectHealthServer(input, options) {
  if (typeof input === "string" && !options) throw new HealthRpcError("input");
  const transport = typeof input === "string" ? /^(ws|wss):/.test(input) ? healthSocketTransport(input, options) : healthHttpTransport(input, options) : input;
  const listing = await transport.request({ operation: "list" }).catch(async (error) => {
    await transport.close().catch(() => {
    });
    throw error;
  });
  const list = listing?.devices;
  if (!Array.isArray(list) || list.length > 128 || typeof listing.targetUserId !== "string" || !listing.targetUserId || typeof listing.subject !== "string") {
    await transport.close();
    throw new HealthRpcError("transport");
  }
  const handles = /* @__PURE__ */ Object.create(null);
  for (const item of list) {
    const id = item?.source?.handleId;
    if (typeof id !== "string" || !/^[A-Za-z][A-Za-z0-9_.-]{0,63}$/.test(id) || Object.hasOwn(handles, id) || ["constructor", "prototype", "__proto__"].includes(id)) {
      await transport.close();
      throw new HealthRpcError("transport");
    }
    const caps = item.capabilities;
    if (!caps || !Array.isArray(caps.read) || !Array.isArray(caps.stream) || !Array.isArray(caps.commands) || caps.commands.length > 128 || caps.read.some(
      (m) => typeof m !== "string" || !Object.hasOwn(healthGetters, m)
    ) || caps.stream.some(
      (m) => typeof m !== "string" || !Object.hasOwn(healthGetters, m)
    ) || caps.commands.some(
      (c) => typeof c !== "string" || !/^[A-Za-z][A-Za-z0-9_.-]{0,63}$/.test(c)
    ) || caps.reservedCommands !== void 0 && (!Array.isArray(caps.reservedCommands) || caps.reservedCommands.length > 128 || new Set(caps.reservedCommands).size !== caps.reservedCommands.length || caps.reservedCommands.some(
      (n) => typeof n !== "string" || !caps.commands.includes(n)
    )) || typeof caps.login !== "boolean" || typeof caps.refresh !== "boolean") {
      await transport.close();
      throw new HealthRpcError("transport");
    }
    const capabilities = Object.freeze({
      read: Object.freeze([...caps.read]),
      stream: Object.freeze([...caps.stream]),
      commands: Object.freeze([...caps.commands]),
      reservedCommands: Object.freeze([...caps.reservedCommands ?? []]),
      login: caps.login,
      refresh: caps.refresh
    });
    const call = (operation, request, metric, streamId, command, external) => {
      const ownSignal = signalOf(request), signal = external ?? ownSignal;
      const clean = ownSignal ? Object.fromEntries(
        Object.entries(request).filter(
          ([key]) => key !== "signal"
        )
      ) : request;
      return transport.request(
        {
          operation,
          deviceId: id,
          ...clean === void 0 ? {} : { request: clean },
          ...metric ? { metric } : {},
          ...streamId ? { streamId } : {},
          ...command ? { command } : {}
        },
        { signal }
      );
    };
    let starting;
    async function* stream(metric, request, signal = signalOf(request)) {
      const streamId = await call("stream.open", request, metric, void 0, void 0, signal);
      try {
        while (true) {
          const next = await call(
            "stream.next",
            void 0,
            void 0,
            streamId,
            void 0,
            signal
          );
          if (next.done) return;
          yield next.value;
        }
      } finally {
        await call("stream.return", void 0, void 0, streamId).catch(() => {
        });
      }
    }
    const handle = {
      source: Object.freeze(item.source),
      setup: (r) => call("setup", r),
      async start(request) {
        if (starting && Object.is(starting.input, request))
          return starting.promise;
        const promise = (async () => {
          const result = await call("start", request);
          if (result.status === "ready") return handle;
          throw new HealthStartError(result);
        })();
        const slot = { input: request, promise };
        if (!starting) starting = slot;
        try {
          return await promise;
        } finally {
          if (starting === slot) starting = void 0;
        }
      },
      command: (name, request) => call("command", request, void 0, void 0, name),
      beginLogin: (r) => call("beginLogin", r),
      completeLogin: (r) => call("completeLogin", r),
      refreshToken: (r) => call("refreshToken", r),
      state: () => call("state"),
      // Registration hints were supplied by the authenticated handshake; permission checks still occur on every live operation.
      capabilities: () => Promise.resolve(capabilities),
      read: (m, r) => call("read", r, m),
      async getData(requests) {
        const signals = [], clean = /* @__PURE__ */ Object.create(null);
        for (const [metric, request] of Object.entries(requests)) {
          const signal = signalOf(request);
          if (signal) {
            signals.push(signal);
            clean[metric] = Object.fromEntries(
              Object.entries(request).filter(
                ([key]) => key !== "signal"
              )
            );
          } else clean[metric] = request;
        }
        const batch = combinedSignal([...new Set(signals)]);
        try {
          return await call(
            "getData",
            clean,
            void 0,
            void 0,
            void 0,
            batch.signal
          );
        } finally {
          batch.close();
        }
      },
      disconnect: () => call("disconnect"),
      stream,
      ...streamControls(stream)
    };
    for (const [metric, getter] of Object.entries(healthGetters))
      Object.defineProperty(handle, getter, {
        value: (r) => call("read", r, metric),
        enumerable: true
      });
    Object.defineProperty(handles, id, {
      value: Object.freeze(handle),
      enumerable: true
    });
  }
  return Object.freeze({
    targetUserId: listing.targetUserId,
    subject: listing.subject,
    devices: Object.freeze(handles),
    device(key) {
      if (!Object.hasOwn(handles, key)) throw new HealthRpcError("input");
      return handles[key];
    },
    start(key, request) {
      if (!Object.hasOwn(handles, key)) throw new HealthRpcError("input");
      return handles[key].start(request);
    },
    close: () => transport.close()
  });
}
export {
  connectHealthServer,
  healthHttpTransport,
  healthSocketTransport
};
