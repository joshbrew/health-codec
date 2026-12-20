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
var HealthStartError = class extends Error {
  constructor(result) {
    super("Health device setup did not complete");
    this.result = result;
    this.name = "HealthStartError";
    this.code = result.status === "action-required" ? "workflow" : result.status;
    this.action = result.status === "action-required" ? result.action : void 0;
  }
  result;
  code;
  action;
};

// src/api/index.ts
import { streamControls } from "./recording.js";
export * from "./sample-buffer.js";

// src/api/stream.ts
async function consumeHealthStream(stream, onReading) {
  if (typeof onReading !== "function")
    throw new TypeError("A stream callback is required");
  let readings = 0;
  for await (const reading of stream) {
    readings++;
    if (await onReading(reading) === false)
      return Object.freeze({ readings, reason: "stopped" });
  }
  return Object.freeze({ readings, reason: "done" });
}

// src/api/index.ts
function defineHealthDevice(definition) {
  return Object.freeze({ ...definition });
}
function healthReady(session) {
  return { status: "ready", session };
}
function healthAction(action) {
  return { status: "action-required", action };
}
function healthReading(data, raw = data, standard) {
  return { data, raw, ...standard === void 0 ? {} : { standard } };
}
var metrics = /* @__PURE__ */ Object.keys(healthGetters);
var bounded = (n, min, max) => {
  if (!Number.isSafeInteger(n) || n < min || n > max) throw new TypeError("Invalid health API bounds");
  return n;
};
var operation = (v) => typeof v === "function";
var signalOf = (v) => {
  const value = v && typeof v === "object" && "signal" in v ? v.signal : void 0;
  return value instanceof AbortSignal ? value : void 0;
};
var isObject = (v) => v !== null && typeof v === "object";
function createHealthApi(sources, options = {}) {
  const max = bounded(options.maxConcurrent ?? 4, 1, 32), timeout = bounded(options.timeoutMs ?? 3e4, 1, 3e5), setupTimeout = bounded(options.setupTimeoutMs ?? 12e4, 1, 6e5);
  const clock = options.clock ?? Date.now, handles = /* @__PURE__ */ Object.create(null);
  const keys = Object.keys(sources);
  if (keys.length > 128) throw new TypeError("Too many health sources");
  for (const handleId of keys) {
    let invoke2 = function(fn, name, args, external, long = false, onLate, withinStream = false, contextSignal, reserved = false) {
      if (reserved ? name !== "disconnect" && reservedPending.size >= max : !withinStream && activeCount() >= max)
        return Promise.resolve(failure("busy", name));
      if (external?.aborted) return Promise.resolve(failure("aborted", name));
      const controller = new AbortController(), generation = epoch;
      pending.add(controller);
      if (reserved) reservedPending.add(controller);
      if (withinStream && contextSignal) streamPending.set(controller, contextSignal);
      return new Promise((resolve) => {
        let returned = false, timer;
        const finish = (value) => {
          if (returned) return;
          returned = true;
          clearTimeout(timer);
          external?.removeEventListener("abort", aborted);
          resolve(value);
        };
        const aborted = () => {
          controller.abort();
          finish(failure("aborted", name));
        };
        external?.addEventListener("abort", aborted, { once: true });
        controller.signal.addEventListener(
          "abort",
          () => finish(failure(generation === epoch ? "aborted" : "closed", name)),
          { once: true }
        );
        timer = setTimeout(
          () => {
            finish(failure("deadline", name));
            controller.abort();
          },
          long ? setupTimeout : timeout
        );
        Promise.resolve().then(async () => {
          if (name !== "disconnect") await options.authorize?.(Object.freeze({ source, operation: name }));
          if (controller.signal.aborted || generation !== epoch) return failure("closed", name);
          return Reflect.apply(fn, definition, [...args, context(contextSignal ?? controller.signal)]);
        }).then(
          (value) => {
            pending.delete(controller);
            reservedPending.delete(controller);
            streamPending.delete(controller);
            if (returned || generation !== epoch) {
              if (onLate) onLate(value);
              return;
            }
            finish(value);
          },
          (error) => {
            pending.delete(controller);
            reservedPending.delete(controller);
            streamPending.delete(controller);
            finish(safeError(error, name));
          }
        );
        if (external?.aborted) aborted();
      });
    }, reading2 = function(metric, value) {
      if (isObject(value) && typeof value.status === "string" && ["unsupported", "setup-required", "busy", "aborted", "deadline", "closed", "source-error"].includes(
        value.status
      ))
        return failure(
          value.status,
          healthGetters[metric],
          typeof value.code === "string" && /^[A-Za-z0-9._-]{1,64}$/.test(value.code) ? value.code : void 0
        );
      if (!isObject(value) || !Object.hasOwn(value, "data") || !Object.hasOwn(value, "raw"))
        return failure("source-error", healthGetters[metric], "invalid-output");
      const receivedTimeMs = clock();
      if (!Number.isSafeInteger(receivedTimeMs) || receivedTimeMs < 0)
        return failure("source-error", healthGetters[metric], "invalid-clock");
      return Object.freeze({
        status: "ok",
        source,
        receivedTimeMs,
        data: Object.freeze({ [metric]: value.data }),
        raw: value.raw,
        ...value.standard === void 0 ? {} : { standard: value.standard }
      });
    }, disconnect2 = function() {
      if (disconnecting) return disconnecting;
      let resolveClose;
      let rejectClose;
      const pendingClose = new Promise((resolve, reject) => {
        resolveClose = resolve;
        rejectClose = reject;
      });
      disconnecting = pendingClose;
      void disconnectOnce().then(() => {
        disconnecting = void 0;
        resolveClose();
      }, (error) => {
        disconnecting = void 0;
        rejectClose(error);
      });
      return pendingClose;
    };
    var invoke = invoke2, reading = reading2, disconnect = disconnect2;
    if (!/^[A-Za-z][A-Za-z0-9_.-]{0,63}$/.test(handleId) || ["constructor", "prototype", "__proto__"].includes(handleId))
      throw new TypeError("Invalid health source key");
    const definition = sources[handleId];
    if (!definition || !operation(definition.setup) || typeof definition.id !== "string" || !definition.id.length || definition.id.length > 128 || /[\x00-\x1f\x7f]/.test(definition.id) || typeof definition.transport !== "string" || !definition.transport.length || definition.transport.length > 64)
      throw new TypeError("Invalid health source definition");
    const source = Object.freeze({
      handleId,
      id: definition.id,
      transport: definition.transport
    });
    const readers = new Map(
      metrics.filter((m) => operation(definition[healthGetters[m]])).map((m) => [m, definition[healthGetters[m]]])
    );
    const streamReaders = new Map(
      metrics.filter((m) => operation(definition.streams?.[m])).map((m) => [m, definition.streams[m]])
    );
    const commands = /* @__PURE__ */ new Map();
    if (definition.commands !== void 0) {
      if (!isObject(definition.commands) || Array.isArray(definition.commands) || Object.keys(definition.commands).length > 128)
        throw new TypeError("Invalid health commands");
      for (const [name, fn] of Object.entries(definition.commands)) {
        if (!/^[A-Za-z][A-Za-z0-9_.-]{0,63}$/.test(name) || ["then", "constructor", "prototype", "__proto__"].includes(name) || !operation(fn))
          throw new TypeError("Invalid health command");
        commands.set(name, fn);
      }
    }
    const terminalNames = definition.terminalCommands ?? [];
    if (!Array.isArray(terminalNames) || terminalNames.length > 128 || new Set(terminalNames).size !== terminalNames.length || terminalNames.some((name) => typeof name !== "string" || !commands.has(name)))
      throw new TypeError("Invalid terminal health commands");
    const terminalCommands = new Set(terminalNames);
    const reservedNames = definition.reservedCommands ?? [];
    if (!Array.isArray(reservedNames) || reservedNames.length > 128 || new Set(reservedNames).size !== reservedNames.length || reservedNames.some((name) => typeof name !== "string" || !commands.has(name)))
      throw new TypeError("Invalid reserved health commands");
    const reservedCommands = new Set(reservedNames);
    const reservedPending = /* @__PURE__ */ new Set();
    const pending = /* @__PURE__ */ new Set(), openStreams = /* @__PURE__ */ new Set();
    const streamPending = /* @__PURE__ */ new Map();
    const activeCount = () => {
      const signals = new Set([...openStreams].map((s) => s.abort.signal));
      return openStreams.size + [...pending].filter((c) => !reservedPending.has(c) && !signals.has(streamPending.get(c))).length;
    };
    let closingNative = false;
    let disconnecting;
    let state = "setup-required", session, epoch = 0;
    let starting;
    const failure = (status, name, code) => Object.freeze({ status, source, operation: name, ...code ? { code } : {} });
    const safeError = (e, name) => failure(
      "source-error",
      name,
      isObject(e) && typeof e.code === "string" && /^[A-Za-z0-9._-]{1,64}$/.test(e.code) ? e.code : "source-error"
    );
    const context = (signal) => ({ source, session, signal });
    async function read(metric, ...args) {
      if (!Object.hasOwn(healthGetters, metric)) throw new TypeError("Unknown health metric");
      const fn = readers.get(metric), name = healthGetters[metric];
      if (!fn) return failure("unsupported", name);
      if (state !== "ready") return failure("setup-required", name);
      const result = await invoke2(fn, name, args.length ? [args[0]] : [void 0], signalOf(args[0]));
      return reading2(metric, result);
    }
    async function getData(requests) {
      if (!isObject(requests) || Array.isArray(requests)) throw new TypeError("Invalid metric requests");
      const requested = Object.keys(requests);
      if (!requested.length || requested.length > metrics.length || requested.some((m) => !Object.hasOwn(healthGetters, m)))
        throw new TypeError("Unknown health metric");
      const generation = epoch, data = /* @__PURE__ */ Object.create(null), raw = /* @__PURE__ */ Object.create(null), results = /* @__PURE__ */ Object.create(null);
      let complete = true;
      for (const metric of requested) {
        const result = generation === epoch ? await read(metric, requests[metric]) : failure("closed", healthGetters[metric]);
        results[metric] = result;
        if (result.status === "ok") {
          data[metric] = result.data[metric];
          raw[metric] = result.raw;
        } else complete = false;
      }
      if (generation !== epoch) {
        for (const metric of requested) {
          delete data[metric];
          delete raw[metric];
          results[metric] = failure("closed", healthGetters[metric]);
        }
        complete = false;
      }
      return Object.freeze({
        status: complete ? "complete" : "partial",
        source,
        data: Object.freeze(data),
        raw: Object.freeze(raw),
        results: Object.freeze(results)
      });
    }
    async function dispose(value) {
      if (isObject(value) && value.status === "ready" && Object.hasOwn(value, "session") && operation(definition.disconnect)) {
        try {
          await Reflect.apply(definition.disconnect, definition, [
            { source, session: value.session, signal: new AbortController().signal }
          ]);
        } catch {
        }
      }
    }
    async function control(name, ...args) {
      const fn = definition[name];
      if (!operation(fn)) return failure("unsupported", name);
      if (closingNative) return failure("busy", name);
      if (name !== "refreshToken" && state === "ready" || state === "setting-up")
        return failure("busy", name);
      if (name === "refreshToken" && state !== "ready") return failure("setup-required", name);
      const previous = state, generation = epoch;
      if (name !== "refreshToken") state = "setting-up";
      const result = await invoke2(
        fn,
        name,
        args.length ? [args[0]] : [void 0],
        signalOf(args[0]),
        name !== "refreshToken",
        (value) => {
          if (name !== "refreshToken") void dispose(value);
        }
      );
      if (generation !== epoch) return failure("closed", name);
      if (isObject(result) && result.status === "ready" && Object.hasOwn(result, "session")) {
        session = result.session;
        state = "ready";
      } else if (isObject(result) && result.status === "action-required" && isObject(result.action)) {
        state = "action-required";
      } else {
        state = previous;
        if (name !== "refreshToken" && (!isObject(result) || ![
          "unsupported",
          "setup-required",
          "busy",
          "aborted",
          "deadline",
          "closed",
          "source-error"
        ].includes(String(result.status))))
          return failure("source-error", name, "invalid-setup-output");
      }
      return result;
    }
    async function* stream(metric, request, external = signalOf(request)) {
      if (!Object.hasOwn(healthGetters, metric)) throw new TypeError("Unknown health metric");
      const name = "stream:" + metric, fn = streamReaders.get(metric);
      if (!fn) {
        yield failure("unsupported", name);
        return;
      }
      if (state !== "ready") {
        yield failure("setup-required", name);
        return;
      }
      if (activeCount() >= max) {
        yield failure("busy", name);
        return;
      }
      const generation = epoch, slot = { abort: new AbortController(), iterator: void 0 };
      let failed = false;
      if (external?.aborted) {
        yield failure("aborted", name);
        return;
      }
      const abort = () => slot.abort.abort();
      external?.addEventListener("abort", abort, { once: true });
      openStreams.add(slot);
      try {
        const native = await invoke2(
          fn,
          name,
          [request],
          slot.abort.signal,
          false,
          void 0,
          true,
          slot.abort.signal
        );
        if (!isObject(native) || !(Symbol.asyncIterator in native)) {
          failed = true;
          slot.abort.abort();
          yield isObject(native) && typeof native.status === "string" ? native : failure("source-error", name, "invalid-stream");
          return;
        }
        const iterable = native;
        slot.iterator = iterable[Symbol.asyncIterator]();
        while (generation === epoch && !slot.abort.signal.aborted) {
          const next = await invoke2(
            () => slot.iterator.next(),
            name,
            [],
            slot.abort.signal,
            false,
            void 0,
            true,
            slot.abort.signal
          );
          if (isObject(next) && typeof next.status === "string") {
            failed = true;
            slot.abort.abort();
            yield next;
            return;
          }
          if (!isObject(next) || next.done !== true && !Object.hasOwn(next, "value")) {
            failed = true;
            slot.abort.abort();
            yield failure("source-error", name, "invalid-stream");
            return;
          }
          if (next.done) return;
          const result = reading2(metric, next.value);
          if (result.status !== "ok") {
            failed = true;
            slot.abort.abort();
          }
          yield result;
          if (result.status !== "ok") return;
        }
      } catch (error) {
        failed = true;
        throw error;
      } finally {
        if (failed || generation !== epoch || external?.aborted) slot.abort.abort();
        external?.removeEventListener("abort", abort);
        try {
          if (slot.iterator?.return)
            await invoke2(
              () => slot.iterator.return(),
              "disconnect",
              [],
              void 0,
              false,
              void 0,
              true,
              slot.abort.signal
            );
        } finally {
          slot.abort.abort();
          openStreams.delete(slot);
        }
      }
    }
    async function disconnectOnce() {
      const old = session, hadSession = state === "ready";
      epoch++;
      state = "setup-required";
      session = void 0;
      for (const c of pending) c.abort();
      for (const s of openStreams) s.abort.abort();
      if (hadSession && operation(definition.disconnect) && !closingNative) {
        closingNative = true;
        const close = async () => {
          try {
            return await Reflect.apply(definition.disconnect, definition, [
              { source, session: old, signal: new AbortController().signal }
            ]);
          } finally {
            closingNative = false;
          }
        };
        const closed = await invoke2(close, "disconnect", [], void 0, true, void 0, true);
        if (isObject(closed) && ["source-error", "deadline", "aborted", "busy", "closed"].includes(String(closed.status)))
          throw Object.assign(new Error("Health source disconnect failed"), { code: closed.status });
      }
    }
    async function start(...args) {
      if (state === "ready") return handle;
      if (starting && Object.is(starting.input, args[0])) return starting.promise;
      const promise = (async () => {
        const result = await control("setup", ...args);
        if (isObject(result) && result.status === "ready") return handle;
        throw new HealthStartError(result);
      })();
      const slot = { input: args[0], promise };
      if (!starting) starting = slot;
      try {
        return await promise;
      } finally {
        if (starting === slot) starting = void 0;
      }
    }
    async function command(name, ...args) {
      const label = "command:" + name, fn = commands.get(name);
      if (!fn) return failure("unsupported", label);
      if (state !== "ready") return failure("setup-required", label);
      const generation = epoch, result = await invoke2(
        async (...values) => ({ value: await Reflect.apply(fn, definition, values) }),
        label,
        [args[0]],
        signalOf(args[0]),
        false,
        void 0,
        false,
        void 0,
        reservedCommands.has(name)
      );
      if (generation !== epoch) return failure("closed", label);
      if (!isObject(result) || !Object.hasOwn(result, "value")) return result;
      if (terminalCommands.has(name)) {
        try {
          await disconnect2();
        } catch (error) {
          return safeError(error, label);
        }
      }
      const receivedTimeMs = clock();
      if (!Number.isSafeInteger(receivedTimeMs) || receivedTimeMs < 0)
        return failure("source-error", label, "invalid-clock");
      return Object.freeze({ status: "ok", source, receivedTimeMs, data: result.value });
    }
    const nativeApi = definition.api ?? Object.freeze({});
    const handle = {
      source,
      api: nativeApi,
      setup: (...a) => control("setup", ...a),
      start,
      command,
      beginLogin: (...a) => control("beginLogin", ...a),
      completeLogin: (...a) => control("completeLogin", ...a),
      refreshToken: (...a) => control("refreshToken", ...a),
      read,
      getData,
      stream,
      ...streamControls(stream),
      disconnect: disconnect2,
      capabilities: () => Object.freeze({
        read: Object.freeze([...readers.keys()]),
        stream: Object.freeze([...streamReaders.keys()]),
        commands: Object.freeze([...commands.keys()]),
        reservedCommands: Object.freeze([...reservedCommands]),
        login: operation(definition.beginLogin),
        refresh: operation(definition.refreshToken)
      }),
      state: () => state
    };
    for (const metric of metrics)
      Object.defineProperty(handle, healthGetters[metric], {
        value: (...args) => read(metric, ...args),
        enumerable: true
      });
    Object.defineProperty(handles, handleId, { value: Object.freeze(handle), enumerable: true });
  }
  const devices = Object.freeze(handles);
  const device = (key) => {
    if (!Object.hasOwn(devices, key)) throw new TypeError("Unknown health source");
    return devices[key];
  };
  return Object.freeze({
    devices,
    device,
    start(key, ...args) {
      return device(key).start(...args);
    },
    async close() {
      await Promise.all(Object.values(devices).map((d) => d.disconnect()));
    }
  });
}
export {
  HealthStartError,
  consumeHealthStream,
  createHealthApi,
  defineHealthDevice,
  healthAction,
  healthGetters,
  healthReading,
  healthReady
};
