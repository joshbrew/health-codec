// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/wear-os/native/running.ts
function runningSession(send, closed) {
  let index = 0, busy = false, phase = "prepared", pending;
  const maxLong = 9223372036854775807n;
  async function dispatch(command, signal) {
    if (closed()) throw new Error("Wear session closed");
    if (busy) throw new Error("Wear exercise command already pending");
    if (pending && JSON.stringify(pending) !== JSON.stringify(command)) throw new Error("Resolve the pending exercise command before sending another");
    if (signal?.aborted) throw signal.reason instanceof Error ? signal.reason : new DOMException("Wear exercise aborted", "AbortError");
    pending = command;
    busy = true;
    try {
      const response = await send({ op: "exercise", commandIndex: index, command }, signal);
      const exercise = response.exercise;
      if (response.commandIndex !== index || !exercise || !["running", "finishing", "result-ready"].includes(exercise.phase) || typeof exercise.watchEpochMs !== "string" || !/^(0|[1-9][0-9]{0,18})$/.test(exercise.watchEpochMs) || BigInt(exercise.watchEpochMs) > maxLong) throw new Error("Invalid exercise receipt");
      const result = { commandIndex: index, phase: exercise.phase, watchEpochMs: BigInt(exercise.watchEpochMs) };
      if (phase !== "result-ready") phase = result.phase;
      index++;
      pending = void 0;
      return result;
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === "wear-rpc-rejected") pending = void 0;
      throw error;
    } finally {
      busy = false;
    }
  }
  const api = Object.freeze({
    get phase() {
      return closed() ? "closed" : phase;
    },
    beginRunning: ({ signal } = {}) => dispatch(Object.freeze({ action: "begin" }), signal),
    feedCadence(input) {
      if (!input || input.clock !== "watch-system-epoch-ms" || !Array.isArray(input.values) || !Array.isArray(input.timestampsEpochMs) || input.values.length < 1 || input.values.length > 200 || input.values.length !== input.timestampsEpochMs.length) throw new TypeError("Explicit paired cadence values/watch epoch times required;max200");
      const values = input.values.map((n) => {
        if (typeof n !== "number" || !Number.isFinite(n) || n < 0 || n > 34028234663852886e22) throw new RangeError("Invalid native cadence value");
        return n;
      });
      const timestamps = input.timestampsEpochMs.map((t, i) => {
        if (typeof t !== "bigint" || t < 0n || t > maxLong || i && t < input.timestampsEpochMs[i - 1]) throw new RangeError("Invalid exact cadence timestamps");
        return t.toString();
      });
      return dispatch(Object.freeze({ action: "cadence", clock: input.clock, values: Object.freeze(values), timestampsEpochMs: Object.freeze(timestamps) }), input.signal);
    },
    finishRunning: ({ signal } = {}) => dispatch(Object.freeze({ action: "finish" }), signal),
    retry({ signal } = {}) {
      if (!pending) return Promise.reject(new Error("No unresolved exercise command"));
      return dispatch(pending, signal);
    }
  });
  return { api, resultReceived() {
    phase = "result-ready";
  } };
}

// src/integrations/wear-os/native/index.ts
function object(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid Wear response");
  return value;
}
function text(value) {
  if (typeof value !== "string" || !value.length || value.length > 256) throw new Error("Invalid Wear identifier");
  return value;
}
function integer(value) {
  if (!Number.isSafeInteger(value) || value < 0) throw new Error("Invalid Wear counter");
  return value;
}
function checkSignal(signal) {
  if (signal !== void 0 && (!signal || typeof signal.aborted !== "boolean" || typeof signal.addEventListener !== "function" || typeof signal.removeEventListener !== "function")) throw new TypeError("Invalid Wear AbortSignal");
}
function decodeWearBatch(value, source, sessionId) {
  const v = object(value);
  if (v.sessionId !== sessionId || !["android-elapsed-realtime-ns", "samsung-sdk-ms"].includes(v.clock)) throw new Error("Wear session/clock mismatch");
  if (!Array.isArray(v.timestamps) || v.timestamps.length < 1 || v.timestamps.length > 64 || !Array.isArray(v.channels) || v.channels.length < 1 || v.channels.length > 8) throw new Error("Wear batch budget exceeded");
  const timestamps = v.timestamps.map((t) => {
    if (typeof t !== "string" || !/^(0|[1-9][0-9]{0,18})$/.test(t) || BigInt(t) > 9223372036854775807n) throw new Error("Invalid exact Wear timestamp");
    return BigInt(t);
  });
  const seen = /* @__PURE__ */ new Set(), valid = [];
  const channels = v.channels.map((raw) => {
    const c = object(raw), key = text(c.key), unit = text(c.unit);
    if (seen.has(key) || !Array.isArray(c.values) || c.values.length !== timestamps.length) throw new Error("Invalid Wear channel shape");
    seen.add(key);
    const mask = new Uint8Array(timestamps.length);
    const values = Float64Array.from(c.values, (x, i) => {
      if (x === null) return NaN;
      if (typeof x !== "number" || !Number.isFinite(x)) throw new Error("Invalid Wear sample");
      mask[i] = 1;
      return x;
    });
    valid.push(mask);
    return { key, unit, values };
  });
  if (!Array.isArray(v.extras) || v.extras.length !== timestamps.length) throw new Error("Invalid Wear metadata");
  const encoded = JSON.stringify(v.extras);
  if (encoded.length > 56e3) throw new Error("Wear metadata budget exceeded");
  const extras = JSON.parse(encoded).map(object);
  if (v.stream === "samsung.sweat-loss" && (channels.length !== 1 || channels[0].key !== "sweatLoss" || channels[0].unit !== "mL" || extras.some((e) => e.STATUS !== void 0 && !Number.isSafeInteger(e.STATUS)))) throw new Error("Invalid native sweat-loss layout/status");
  return { source: createSource(source), sessionId, stream: text(v.stream), sequence: integer(v.sequence), sampleSequence: integer(v.sampleSequence), droppedSamples: integer(v.droppedSamples), clockId: `${v.clock}:${sessionId}`, clock: v.clock, timestamps, channels, valid, extras };
}
function wearBatchToSignalBlock(batch, options) {
  const { sampleRateHz, toleranceMs, origin } = options;
  integer(options.sequence);
  if (!(sampleRateHz > 0 && sampleRateHz <= 1e5) || !Number.isFinite(sampleRateHz) || !Number.isFinite(toleranceMs) || toleranceMs < 0 || toleranceMs > 500 / sampleRateHz || typeof origin !== "bigint" || !options.channels.length || new Set(options.channels).size !== options.channels.length) throw new Error("Invalid explicit Wear timing policy");
  const scale = batch.clock === "android-elapsed-realtime-ns" ? 1e6 : 1;
  const relativeMs = (t) => {
    const delta = t - origin;
    if (delta > BigInt(Number.MAX_SAFE_INTEGER) || delta < -BigInt(Number.MAX_SAFE_INTEGER)) throw new Error("Wear timing origin too distant");
    return Number(delta) / scale;
  };
  const startTimeMs = relativeMs(batch.timestamps[0]);
  for (let i = 0; i < batch.timestamps.length; i++) {
    if (i && batch.timestamps[i] <= batch.timestamps[i - 1] || Math.abs(relativeMs(batch.timestamps[i]) - startTimeMs - i * 1e3 / sampleRateHz) > toleranceMs) throw new Error("Irregular Wear timestamps require explicit resampling");
  }
  const channels = options.channels.map((key) => {
    const i = batch.channels.findIndex((c) => c.key === key);
    if (i < 0 || batch.valid[i].some((v) => v !== 1)) throw new Error("Missing Wear channel samples cannot enter DSP");
    return { ...batch.channels[i], values: batch.channels[i].values.slice() };
  });
  return { source: batch.source, streamId: `wear:${batch.stream}`, sequence: options.sequence, sampleRateHz, startTimeMs, clockId: `${batch.clockId}:origin:${origin}`, channels, wear: { timestamps: [...batch.timestamps], origin, sampleSequence: batch.sampleSequence, droppedSamples: batch.droppedSamples, extras: batch.extras } };
}
function createWearClient(bridge, options = {}) {
  const timeoutMs = options.timeoutMs ?? 8e3, cleanupTimeoutMs = options.cleanupTimeoutMs ?? 4e3;
  for (const n of [timeoutMs, cleanupTimeoutMs]) if (!Number.isSafeInteger(n) || n < 1 || n > 6e4) throw new RangeError("Wear deadline must be 1..60000 ms");
  const pending = { normal: false, cleanup: false };
  let activeSession;
  const aborted = (signal) => signal.reason instanceof Error ? signal.reason : new DOMException("Wear operation aborted", "AbortError");
  function call(dispatch, signal, cleanup = false) {
    checkSignal(signal);
    if (signal?.aborted) return Promise.reject(aborted(signal));
    const slot = cleanup ? "cleanup" : "normal";
    if (pending[slot] || !cleanup && pending.cleanup) return Promise.reject(new Error("Wear bridge request still pending"));
    pending[slot] = true;
    return new Promise((resolve, reject) => {
      const controller = new AbortController();
      let settled = false;
      const finish = (error, value) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        signal?.removeEventListener("abort", abort);
        if (error !== void 0) reject(error);
        else resolve(value);
      };
      const abort = () => {
        const error = aborted(signal);
        controller.abort(error);
        finish(error);
      };
      const timer = setTimeout(() => {
        const error = new Error("Wear bridge deadline exceeded");
        error.name = "TimeoutError";
        controller.abort(error);
        finish(error);
      }, cleanup ? cleanupTimeoutMs : timeoutMs);
      signal?.addEventListener("abort", abort, { once: true });
      Promise.resolve().then(() => {
        if (controller.signal.aborted) throw controller.signal.reason;
        return dispatch(controller.signal);
      }).then((value) => {
        pending[slot] = false;
        finish(void 0, value);
      }, (error) => {
        pending[slot] = false;
        finish(error);
      });
      if (signal?.aborted) abort();
    });
  }
  async function rpc(nodeId, request, signal, cleanup = false, onDispatch) {
    const v = object(await call((s) => {
      onDispatch?.();
      return bridge.exchange({ nodeId: text(nodeId), request: { version: 1, ...request }, signal: s });
    }, signal, cleanup));
    if (v.version !== 1) throw new Error("Invalid Wear RPC version");
    if (v.ok !== true) throw Object.assign(new Error(typeof v.error === "string" ? v.error : "Wear RPC rejected"), { code: v.ok === false ? "wear-rpc-rejected" : "wear-rpc-invalid" });
    return v;
  }
  return {
    async devices({ signal } = {}) {
      const result = await call((s) => bridge.nodes({ signal: s }), signal);
      if (!Array.isArray(result.nodes) || result.nodes.length > 64) throw new Error("Invalid Wear node inventory");
      return result.nodes.filter((n) => n.nearby === true).map((n) => ({ id: text(n.id), name: text(n.name) }));
    },
    async capabilities(nodeId, { signal } = {}) {
      const v = await rpc(nodeId, { op: "capabilities" }, signal);
      if (typeof v.armed !== "boolean" || typeof v.samsung !== "string" || !Array.isArray(v.streams) || v.streams.length > 32) throw new Error("Invalid Wear capabilities");
      const ids = /* @__PURE__ */ new Set();
      const streams = v.streams.map((raw) => {
        const c = object(raw), id = text(c.id);
        if (ids.has(id) || !["android", "samsung"].includes(c.provider) || !["continuous", "on-demand", "exercise"].includes(c.mode) || !["granted", "required"].includes(c.permission) || !(c.nominalRateHz === null || Number.isFinite(c.nominalRateHz) && c.nominalRateHz > 0) || !Array.isArray(c.channels) || c.channels.length < 1 || c.channels.length > 8) throw new Error("Invalid Wear capability");
        ids.add(id);
        const keys = /* @__PURE__ */ new Set();
        const channels = c.channels.map((x) => {
          const ch = object(x), key = text(ch.key);
          if (keys.has(key)) throw new Error("Duplicate Wear channel");
          keys.add(key);
          return { key, unit: text(ch.unit) };
        });
        return { id, provider: c.provider, mode: c.mode, permission: c.permission, nominalRateHz: c.nominalRateHz, channels };
      });
      return { armed: v.armed, samsung: v.samsung, streams };
    },
    async start(options2) {
      checkSignal(options2.signal);
      const source = createSource(options2.source), nodeId = text(options2.nodeId), streams = options2.streams.map(text);
      if (source.deviceId !== nodeId || streams.length < 1 || streams.length > 8 || new Set(streams).size !== streams.length) throw new Error("Invalid explicit Wear device/streams");
      const androidPeriodUs = options2.androidPeriodUs ?? 2e4;
      if (!Number.isSafeInteger(androidPeriodUs) || androidPeriodUs < 5e3 || androidPeriodUs > 1e6) throw new Error("Wear Android period must be 5000..1000000 us");
      const exercise = streams.includes("samsung.sweat-loss");
      if (exercise && streams.length !== 1) throw new TypeError("Sweat loss requires an exclusive exercise session");
      const composition = streams.some((s) => s === "samsung.bia" || s === "samsung.mf-bia") || exercise;
      let samsungUserProfile;
      if (composition !== (options2.samsungUserProfile !== void 0)) throw new TypeError("Samsung user profile is required only for BIA/MF-BIA or sweat-loss exercise");
      if (composition) {
        const p = options2.samsungUserProfile, fields = ["heightCm", "weightKg", "age", "gender"];
        if (!p || typeof p !== "object" || Object.getOwnPropertyNames(p).length !== 4 || Object.getOwnPropertySymbols(p).length || fields.some((k) => !Object.getOwnPropertyDescriptor(p, k) || !("value" in Object.getOwnPropertyDescriptor(p, k)))) throw new TypeError("Invalid Samsung user profile fields");
        const { heightCm, weightKg, age, gender } = p;
        if (!Number.isFinite(heightCm) || heightCm < 20 || heightCm > 300 || !Number.isFinite(weightKg) || weightKg < 2 || weightKg > 500 || !Number.isSafeInteger(age) || age < 0 || age > 200 || ![0, 1].includes(gender)) throw new RangeError("Invalid Samsung user profile range");
        samsungUserProfile = { heightCm, weightKg, age, gender };
      }
      if (options2.signal?.aborted) throw aborted(options2.signal);
      if (activeSession) throw new Error("Wear session already active or cleanup unconfirmed");
      const sessionId = globalThis.crypto.randomUUID();
      activeSession = sessionId;
      let closed = false, reading = false, readIndex = 0;
      const lifetime = new AbortController();
      let startIssued = false;
      const running = exercise ? runningSession(async (request, signal) => {
        const controller = new AbortController(), inputs = [lifetime.signal, ...signal ? [signal] : []];
        checkSignal(signal);
        const abort = () => controller.abort(inputs.find((s) => s.aborted)?.reason);
        for (const s of inputs) s.addEventListener("abort", abort, { once: true });
        if (inputs.some((s) => s.aborted)) abort();
        try {
          const v = await rpc(nodeId, { ...request, sessionId }, controller.signal);
          if (v.sessionId !== sessionId || closed) throw new Error("Exercise session mismatch/closed");
          return v;
        } finally {
          for (const s of inputs) s.removeEventListener("abort", abort);
        }
      }, () => closed) : void 0;
      let stopping;
      const abortSession = () => {
        void stop().catch(() => {
        });
      };
      const stop = () => {
        if (!stopping) {
          closed = true;
          lifetime.abort(new DOMException("Wear session closed", "AbortError"));
          options2.signal?.removeEventListener("abort", abortSession);
          stopping = rpc(nodeId, { op: "stop", sessionId }, void 0, true).then((v) => {
            const result = { discardedQueuedSamples: integer(v.discardedQueuedSamples), unacknowledgedSamples: integer(v.unacknowledgedSamples) };
            if (activeSession === sessionId) activeSession = void 0;
            return result;
          });
        }
        return stopping;
      };
      try {
        const v = await rpc(nodeId, { op: "start", sessionId, streams, androidPeriodUs, ...samsungUserProfile ? { samsungUserProfile } : {} }, options2.signal, false, () => {
          startIssued = true;
        });
        if (v.sessionId !== sessionId) throw new Error("Wear start session mismatch");
        options2.signal?.addEventListener("abort", abortSession, { once: true });
        if (options2.signal?.aborted) throw aborted(options2.signal);
      } catch (error) {
        if (!startIssued) {
          if (activeSession === sessionId) activeSession = void 0;
          throw error;
        }
        const failure = new Error(error instanceof Error ? error.message : "Wear startup failed", { cause: error });
        failure.name = error instanceof Error ? error.name : "Error";
        try {
          Object.defineProperty(failure, "closeResult", { value: await stop() });
        } catch (cleanupError) {
          Object.defineProperty(failure, "cleanupError", { value: cleanupError });
        }
        throw failure;
      }
      return {
        sessionId,
        get closed() {
          return closed;
        },
        stop,
        exercise: running?.api,
        async read({ signal } = {}) {
          checkSignal(signal);
          if (closed || reading) throw new Error(closed ? "Wear session closed" : "Wear read already pending");
          reading = true;
          const controller = new AbortController();
          const inputs = [lifetime.signal, ...signal ? [signal] : []];
          const abortRead = () => controller.abort(inputs.find((s) => s.aborted)?.reason);
          for (const s of inputs) s.addEventListener("abort", abortRead, { once: true });
          if (inputs.some((s) => s.aborted)) abortRead();
          try {
            const v = await rpc(nodeId, { op: "read", sessionId, readIndex }, controller.signal);
            if (v.sessionId !== sessionId || v.readIndex !== readIndex) throw new Error("Wear read response mismatch");
            const batch = v.batch === null ? null : decodeWearBatch(v.batch, source, sessionId);
            if (batch && !streams.includes(batch.stream)) throw new Error("Unrequested Wear stream");
            if (closed) throw new Error("Wear session closed");
            if (batch?.stream === "samsung.sweat-loss") running?.resultReceived();
            readIndex++;
            return batch;
          } finally {
            for (const s of inputs) s.removeEventListener("abort", abortRead);
            reading = false;
          }
        }
      };
    }
  };
}
export {
  createWearClient,
  decodeWearBatch,
  wearBatchToSignalBlock
};
