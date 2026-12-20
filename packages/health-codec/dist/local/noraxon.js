// src/integrations/noraxon/types.ts
var NoraxonError = class extends Error {
  constructor(code, httpStatus, outcome) {
    super(`Noraxon: ${code}`);
    this.code = code;
    this.httpStatus = httpStatus;
    this.outcome = outcome;
    this.name = "NoraxonError";
  }
  code;
  httpStatus;
  outcome;
};

// src/integrations/noraxon/codec.ts
var integer = (n, min = 0, max = Number.MAX_SAFE_INTEGER) => {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new NoraxonError("input");
  return n;
};
var object = (x) => !!x && typeof x === "object" && !Array.isArray(x);
var safeIndex = (x) => typeof x === "number" && Number.isSafeInteger(x) && x >= 0;
var text = (x) => typeof x === "string" && x.length <= 4096;
function parseNoraxonJson(text2, maxNodes = 262144, maxDepth = 32) {
  integer(maxNodes, 1, 1048576);
  integer(maxDepth, 1, 64);
  if (typeof text2 !== "string") throw new NoraxonError("input");
  if (text2.length > 16777216) throw new NoraxonError("capacity");
  let x;
  try {
    x = JSON.parse(text2);
  } catch {
    throw new NoraxonError("format");
  }
  let nodes = 0;
  const stack = [{ values: [x], index: 0, depth: 0 }];
  while (stack.length) {
    const frame = stack[stack.length - 1];
    if (frame.index === frame.values.length) {
      stack.pop();
      continue;
    }
    const v = frame.values[frame.index++];
    if (++nodes > maxNodes || frame.depth > maxDepth)
      throw new NoraxonError("capacity");
    if (typeof v === "number" && !Number.isFinite(v))
      throw new NoraxonError("format");
    if (v && typeof v === "object") {
      const values = Array.isArray(v) ? v : Object.values(v);
      if (values.length > maxNodes - nodes) throw new NoraxonError("capacity");
      stack.push({ values, index: 0, depth: frame.depth + 1 });
    }
  }
  if (!object(x)) throw new NoraxonError("format");
  if (x.error) throw new NoraxonError("fault");
  return x;
}
function noraxonHeaders(x) {
  if (!object(x)) throw new NoraxonError("format");
  if (x.ver !== 1 && x.ver !== "1") throw new NoraxonError("unsupported");
  if (!Array.isArray(x.headers) || !x.headers.length || x.headers.length > 1024)
    throw new NoraxonError("format");
  const seen = /* @__PURE__ */ new Set();
  for (const h of x.headers) {
    if (!object(h) || !safeIndex(h.index) || seen.has(h.index) || !["name", "id", "type", "device", "units"].every((k) => text(h[k])) || typeof h.samplerate !== "number" || !Number.isFinite(h.samplerate) || h.samplerate < 0)
      throw new NoraxonError("format");
    if (h.timestamp0_pc_us != null && !safeIndex(h.timestamp0_pc_us))
      throw new NoraxonError("format");
    if (h.ppm != null && (typeof h.ppm !== "number" || !Number.isFinite(h.ppm) || h.ppm <= -1e6))
      throw new NoraxonError("format");
    if (h.timestamp0_pc_us != null && !(h.samplerate > 0))
      throw new NoraxonError("format");
    seen.add(h.index);
  }
  return x;
}
function noraxonSamples(x) {
  if (!object(x) || !Array.isArray(x.channels) || x.channels.length > 4096)
    throw new NoraxonError("format");
  for (const b of x.channels) {
    if (!object(b) || !safeIndex(b.index) || !Array.isArray(b.samples) || !b.samples.every((v) => typeof v === "number" && Number.isFinite(v)) || (b.samples.length ? !safeIndex(b.sampleindex) : b.sampleindex !== void 0 && !safeIndex(b.sampleindex)))
      throw new NoraxonError("format");
  }
  return x;
}
function sameNoraxonSchema(a, b) {
  return ["index", "id", "name", "type", "device", "units", "samplerate"].every(
    (k) => a[k] === b[k]
  );
}
var noraxonComponents = (type) => type.startsWith("real.") ? 1 : type.startsWith("vector3.") ? 3 : null;
function noraxonChannels(input, expected, revision) {
  const headers = new Map(input.headers.data.headers.map((h) => [h.index, h])), next = new Map(expected), out = [];
  for (const b of input.samples.data.channels) {
    const header = headers.get(b.index);
    if (!header) throw new NoraxonError("descriptor");
    if (!b.samples.length) continue;
    const first = b.sampleindex;
    const components = noraxonComponents(header.type);
    if (components && b.samples.length % components)
      throw new NoraxonError("format");
    const count = components ? b.samples.length / components : null, prior = next.get(b.index);
    if (count !== null && !Number.isSafeInteger(first + count))
      throw new NoraxonError("format");
    const continuity = count === null ? { kind: "unknown" } : prior === void 0 ? { kind: "first" } : {
      kind: first === prior ? "contiguous" : first > prior ? "gap" : "backward",
      expectedIndex: prior,
      delta: first - prior
    };
    if (count !== null) next.set(b.index, Math.max(prior ?? 0, first + count));
    const period = header.samplerate > 0 ? 1e6 / header.samplerate * (1 + (header.ppm ?? 0) / 1e6) : 0;
    if (header.timestamp0_pc_us != null && (!Number.isFinite(period) || period <= 0))
      throw new NoraxonError("format");
    out.push({
      header,
      sampleindex: first,
      values: Float64Array.from(b.samples),
      components,
      sampleCount: count,
      continuity,
      timing: header.timestamp0_pc_us != null ? {
        revision,
        clockId: `noraxon-MR-QPC:${JSON.stringify([input.source.targetUserId, input.source.connectionId, input.source.deviceId])}`,
        timestamp0_pc_us: header.timestamp0_pc_us,
        ppm: header.ppm ?? 0,
        samplePeriodUs: period
      } : null,
      raw: b
    });
  }
  expected.clear();
  for (const [key, value] of next) expected.set(key, value);
  return out;
}

// src/integrations/noraxon/client.ts
function createNoraxonClient(options) {
  let url;
  try {
    url = new URL(options.url);
  } catch {
    throw new NoraxonError("input");
  }
  if (!["http:", "https:"].includes(url.protocol) || url.pathname !== "/" || url.search || url.hash || url.username || url.password || options.allowControl !== void 0 && typeof options.allowControl !== "boolean")
    throw new NoraxonError("input");
  const endpoint = url.origin, fetcher = options.fetch ?? globalThis.fetch, timeout = integer(options.timeoutMs ?? 5e3, 1, 3e5), closeTimeout = integer(options.closeTimeoutMs ?? 2e3, 1, 3e4), maxBytes = integer(options.maxBytes ?? 4194304, 128, 16777216), maxNodes = integer(options.maxNodes ?? 262144, 1, 1048576), maxDepth = integer(options.maxDepth ?? 32, 1, 64);
  if (typeof fetcher !== "function") throw new NoraxonError("input");
  let closed = false, busy = false, requests = 0, responses = 0, failure, pending, stop, closing;
  const call = async (path, parse, request) => {
    if (closed) throw new NoraxonError("closed");
    if (busy) throw new NoraxonError("busy");
    if (request?.signal?.aborted) throw new NoraxonError("aborted");
    busy = true;
    const controller = new AbortController(), until = performance.now() + timeout;
    let problem, reader, rejectStopped = () => {
    }, dispatched = false;
    const uncertain = () => dispatched && (path === "/enable/all" || path === "/disable/all") ? "unknown" : void 0;
    const interrupt = (code) => {
      problem ??= new NoraxonError(code, void 0, uncertain());
      failure = problem.code;
      closed = true;
      controller.abort();
      void reader?.cancel().catch(() => {
      });
      rejectStopped(problem);
    };
    stop = () => interrupt("closed");
    const abort = () => interrupt("aborted"), timer = setTimeout(() => interrupt("deadline"), timeout);
    request?.signal?.addEventListener("abort", abort, { once: true });
    const check = () => {
      if (performance.now() >= until) interrupt("deadline");
      if (problem) throw problem;
    };
    const operation = (async () => {
      try {
        check();
        requests++;
        dispatched = true;
        const response = await fetcher(endpoint + path, {
          method: "GET",
          redirect: "error",
          credentials: "omit",
          cache: "no-store",
          headers: { accept: "application/json" },
          signal: controller.signal
        });
        if (controller.signal.aborted) {
          void response.body?.cancel().catch(() => {
          });
          check();
        }
        if (response.status !== 200) {
          void response.body?.cancel().catch(() => {
          });
          throw new NoraxonError("http", response.status);
        }
        const length = response.headers.get("content-length");
        if (length !== null && (!/^\d+$/.test(length) || Number(length) > maxBytes)) {
          void response.body?.cancel().catch(() => {
          });
          throw new NoraxonError("capacity");
        }
        if (!response.body) throw new NoraxonError("format");
        reader = response.body.getReader();
        const decoder = new TextDecoder("utf-8", { fatal: true }), parts = [];
        let bytes = 0, chunks = 0;
        for (; ; ) {
          check();
          const r = await reader.read();
          check();
          if (r.done) break;
          if (!(r.value instanceof Uint8Array))
            throw new NoraxonError("format");
          bytes += r.value.byteLength;
          if (bytes > maxBytes) throw new NoraxonError("capacity");
          try {
            parts.push(decoder.decode(r.value, { stream: true }));
          } catch {
            throw new NoraxonError("format");
          }
          if (++chunks % 128 === 0) await new Promise((r2) => setTimeout(r2, 0));
        }
        try {
          parts.push(decoder.decode());
        } catch {
          throw new NoraxonError("format");
        }
        const text2 = parts.join("");
        check();
        const json = parseNoraxonJson(text2, maxNodes, maxDepth), data = parse(json);
        check();
        responses++;
        return { data, raw: { json, text: text2 } };
      } catch (e) {
        const original = problem ?? (e instanceof NoraxonError ? e : new NoraxonError("transport")), safe = uncertain() ? new NoraxonError(original.code, original.httpStatus, "unknown") : original;
        problem = safe;
        failure = safe.code;
        closed = true;
        controller.abort();
        throw safe;
      } finally {
        if (reader) {
          await reader.cancel().catch(() => {
          });
          try {
            reader.releaseLock();
          } catch {
          }
        }
      }
    })();
    pending = operation;
    const settled = () => {
      if (pending === operation) {
        pending = void 0;
        stop = void 0;
        busy = false;
      }
    };
    try {
      return await Promise.race([
        operation,
        new Promise((_, reject) => {
          rejectStopped = reject;
          if (problem) reject(problem);
        })
      ]);
    } finally {
      clearTimeout(timer);
      request?.signal?.removeEventListener("abort", abort);
      operation.then(settled, settled);
    }
  };
  const client = {
    get closed() {
      return closed;
    },
    getHeaders: (r) => call("/headers", noraxonHeaders, r),
    getSamples: (r) => call("/samples", noraxonSamples, r),
    stats: () => ({ requests, responses, failure }),
    close() {
      if (closing) return closing;
      closed = true;
      stop?.();
      const p = pending;
      closing = new Promise((resolve) => {
        const t = setTimeout(() => resolve({ forced: true }), closeTimeout);
        Promise.resolve(p).catch(() => {
        }).then(() => {
          clearTimeout(t);
          resolve({ forced: false });
        });
      });
      return closing;
    }
  };
  if (options.allowControl === true)
    return {
      ...client,
      get closed() {
        return closed;
      },
      enableAll: (r) => call("/enable/all", (json) => json, r),
      disableAll: (r) => call("/disable/all", (json) => json, r)
    };
  return client;
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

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

// src/api/index.ts
function healthReady(session) {
  return { status: "ready", session };
}
function healthReading(data, raw = data, standard) {
  return { data, raw, ...standard === void 0 ? {} : { standard } };
}

// src/api/callback.ts
var LocalDeviceError = class extends Error {
  constructor(code) {
    super(`Local source ${code}`);
    this.code = code;
    this.name = "LocalDeviceError";
  }
  code;
};

// src/api/pull.ts
var bounded = (n, min, max) => {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new RangeError("Invalid pull source limits");
  return n;
};
function pullDevice(options) {
  options = { ...options };
  const firstWait = bounded(options.emptyPollMs ?? 10, 1, 1e3), maxWait = bounded(options.maxEmptyPollMs ?? 250, firstWait, 5e3), maxSkip = bounded(options.maxSkippedReadings ?? 64, 1, 4096);
  if (typeof options.connect !== "function" || options.validate !== void 0 && typeof options.validate !== "function" || options.isDone !== void 0 && typeof options.isDone !== "function")
    throw new TypeError("Invalid pull source");
  const routes = /* @__PURE__ */ new Map();
  for (const [key, value] of Object.entries(options.routes ?? {})) {
    if (!Object.hasOwn(healthGetters, key) || !value || typeof value.read !== "function" || typeof value.select !== "function" || value.raw !== void 0 && typeof value.raw !== "function" || value.readerKey !== void 0 && (typeof value.readerKey !== "string" || !value.readerKey.length || value.readerKey.length > 256 || value.readerKey.includes("\0")))
      throw new TypeError("Invalid pull route");
    routes.set(key, Object.freeze({ ...value }));
  }
  if (!routes.size) throw new TypeError("At least one pull route required");
  let current;
  function close(s, error = new LocalDeviceError("closed")) {
    if (s.closing) return s.closing;
    s.closed = true;
    s.error ??= error;
    s.closePending = true;
    s.closing = Promise.resolve().then(async () => {
      if (s.connection) s.lastClose = await s.connection.close();
    }).finally(() => {
      s.closePending = false;
    });
    s.life.abort();
    return s.closing;
  }
  const fail = (s, error) => {
    void close(
      s,
      error instanceof LocalDeviceError ? error : new LocalDeviceError("source-error")
    ).catch(() => {
    });
  };
  const check = (s) => {
    if (s.closed || s.connection?.closed)
      throw s.error ?? new LocalDeviceError("closed");
  };
  function wait(s, ms) {
    return new Promise((resolve, reject) => {
      const abort = () => {
        clearTimeout(timer);
        s.life.signal.removeEventListener("abort", abort);
        reject(s.error ?? new LocalDeviceError("aborted"));
      };
      const timer = setTimeout(() => {
        s.life.signal.removeEventListener("abort", abort);
        resolve();
      }, ms);
      s.life.signal.addEventListener("abort", abort, { once: true });
      if (s.life.signal.aborted) abort();
    });
  }
  async function* consume(metric, _request, context) {
    const s = current, route = routes.get(metric);
    if (!s || s.connection !== context.session || !route)
      throw new LocalDeviceError("closed");
    check(s);
    const readerKey = route.readerKey ?? "";
    if (s.readers.has(readerKey)) throw new LocalDeviceError("busy");
    if (context.signal.aborted) throw new LocalDeviceError("aborted");
    s.readers.add(readerKey);
    const abort = () => fail(s, new LocalDeviceError("aborted"));
    context.signal.addEventListener("abort", abort, { once: true });
    try {
      let pause = firstWait, skipped = 0;
      for (; ; ) {
        check(s);
        s.pulls++;
        const raw = await route.read(s.connection);
        check(s);
        if (raw === null) {
          s.emptyPulls++;
          await wait(s, pause);
          pause = Math.min(pause * 2, maxWait);
          continue;
        }
        pause = firstWait;
        const end = options.isDone?.(raw);
        if (end !== void 0 && typeof end !== "boolean") {
          void Promise.resolve(end).catch(() => {
          });
          throw new LocalDeviceError("invalid-output");
        }
        const done = end === true;
        const data = route.select(raw, s.connection);
        if (data && typeof data.then === "function")
          throw new LocalDeviceError("invalid-output");
        if (data === void 0) {
          s.ignored++;
          if (done) return;
          if (++skipped > maxSkip) throw new LocalDeviceError("capacity");
          continue;
        }
        skipped = 0;
        s.delivered++;
        yield healthReading(data, route.raw ? route.raw(raw) : raw);
        if (done) return;
      }
    } catch (error) {
      fail(s, error);
      throw error;
    } finally {
      context.signal.removeEventListener("abort", abort);
      s.readers.delete(readerKey);
    }
  }
  const streams = {}, readers = {};
  for (const metric of routes.keys()) {
    streams[metric] = (request, context) => consume(metric, request, context);
    readers[healthGetters[metric]] = async (request, context) => {
      const iterator = consume(metric, request, context);
      try {
        const first = await iterator.next();
        if (first.done) throw new LocalDeviceError("closed");
        return first.value;
      } finally {
        await iterator.return(void 0);
      }
    };
  }
  const api = Object.freeze({
    connection() {
      if (!current?.connection) throw new LocalDeviceError("closed");
      check(current);
      return current.connection;
    },
    stats: () => Object.freeze({
      pulls: current?.pulls ?? 0,
      emptyPulls: current?.emptyPulls ?? 0,
      ignored: current?.ignored ?? 0,
      delivered: current?.delivered ?? 0
    }),
    get lastCloseResult() {
      return current?.lastClose;
    }
  });
  return Object.freeze({
    id: options.id,
    transport: options.transport,
    ...readers,
    streams: Object.freeze(streams),
    api,
    async setup(input, context) {
      if (current && (current.opening || current.closePending || !current.closed))
        throw new LocalDeviceError("busy");
      const s = {
        closed: false,
        readers: /* @__PURE__ */ new Set(),
        opening: true,
        closePending: false,
        life: new AbortController(),
        pulls: 0,
        emptyPulls: 0,
        ignored: 0,
        delivered: 0
      };
      current = s;
      const abort = () => fail(s, new LocalDeviceError("aborted"));
      context.signal.addEventListener("abort", abort, { once: true });
      try {
        if (context.signal.aborted) throw new LocalDeviceError("aborted");
        const result = options.connect(input, s.life.signal);
        s.connection = result && typeof result.then === "function" ? await result : result;
        if (s.closed || context.signal.aborted) {
          s.lastClose = await s.connection.close();
          throw s.error ?? new LocalDeviceError("aborted");
        }
        s.life.signal.addEventListener(
          "abort",
          () => {
            void close(s).catch(() => {
            });
          },
          { once: true }
        );
        await s.connection.ready;
        check(s);
        await options.validate?.(s.connection, input);
        check(s);
        return healthReady(s.connection);
      } catch (error) {
        if (!s.connection && error && typeof error === "object") {
          const receipt = Object.getOwnPropertyDescriptor(error, "closeResult");
          if (receipt && "value" in receipt) s.lastClose = receipt.value;
        }
        await close(s).catch(() => {
        });
        throw error;
      } finally {
        s.opening = false;
        context.signal.removeEventListener("abort", abort);
      }
    },
    async disconnect(context) {
      if (current?.connection === context.session) await close(current);
    }
  });
}

// src/integrations/noraxon/device.ts
var freezeHeaders = (snapshot) => {
  const stack = [snapshot];
  while (stack.length) {
    const node = stack.pop();
    for (const v of Object.values(node))
      if (v && typeof v === "object" && !Object.isFrozen(v)) stack.push(v);
    Object.freeze(node);
  }
  return snapshot;
};
async function openNoraxon(options) {
  const source = createSource(options.source), refresh = integer(options.refreshHeadersMs ?? 2e3, 1, 3e5), interval = integer(options.sampleIntervalMs ?? 8, 0, 6e4);
  if (source.transport !== "http" || !["external", "enable-all"].includes(options.channelControl) || options.allowControl !== void 0 && typeof options.allowControl !== "boolean")
    throw new NoraxonError("input");
  const controlled = options.channelControl === "enable-all" || options.allowControl === true ? createNoraxonClient({ ...options, allowControl: true }) : void 0, client = controlled ?? createNoraxonClient({ ...options, allowControl: false }), expected = /* @__PURE__ */ new Map();
  let headers, revision = 0, lastRefresh = performance.now(), lastPull = -Infinity, sequence = 0, reading = false, nativeBusy = false, closed = false, cancelWait;
  try {
    headers = freezeHeaders(
      await client.getHeaders({ signal: options.signal })
    );
    if (options.channelControl === "enable-all")
      await controlled.enableAll({ signal: options.signal });
  } catch (e) {
    await client.close();
    throw e;
  }
  const native = async (operation) => {
    if (closed || client.closed) throw new NoraxonError("closed");
    if (reading || nativeBusy) throw new NoraxonError("busy");
    nativeBusy = true;
    try {
      return await operation();
    } finally {
      nativeBusy = false;
    }
  };
  const tools = {
    get closed() {
      return closed || client.closed;
    },
    getHeaders: (request) => native(() => client.getHeaders(request)),
    getSamples: (request) => native(() => client.getSamples(request)),
    stats: () => client.stats(),
    close: () => connection.close(),
    ...controlled ? {
      enableAll: (request) => native(() => controlled.enableAll(request)),
      disableAll: (request) => native(() => controlled.disableAll(request))
    } : {}
  };
  const connection = {
    source,
    client: tools,
    get closed() {
      return closed || client.closed;
    },
    metadata: () => structuredClone(headers),
    async read() {
      if (closed || client.closed) throw new NoraxonError("closed");
      if (reading || nativeBusy) throw new NoraxonError("busy");
      reading = true;
      try {
        const wait = lastPull + interval - performance.now();
        if (wait > 0)
          await new Promise((resolve, reject) => {
            const t = setTimeout(() => {
              cancelWait = void 0;
              resolve();
            }, wait);
            cancelWait = () => {
              clearTimeout(t);
              cancelWait = void 0;
              reject(new NoraxonError("closed"));
            };
          });
        if (closed) throw new NoraxonError("closed");
        if (performance.now() - lastRefresh >= refresh) {
          const next = await client.getHeaders();
          const pinned = new Map(headers.data.headers.map((h) => [h.index, h]));
          if (next.data.headers.length !== pinned.size || next.data.headers.some(
            (h) => !pinned.has(h.index) || !sameNoraxonSchema(pinned.get(h.index), h)
          ))
            throw new NoraxonError("descriptor");
          if (next.data.headers.some((h) => {
            const old = pinned.get(h.index);
            return old.timestamp0_pc_us !== h.timestamp0_pc_us || old.ppm !== h.ppm;
          }))
            revision++;
          headers = freezeHeaders(next);
          lastRefresh = performance.now();
        }
        lastPull = performance.now();
        const samples = await client.getSamples(), base = { source, sequence, headers, samples }, channels = noraxonChannels(base, expected, revision);
        if (!channels.length) return null;
        sequence++;
        return { ...base, channels };
      } catch (e) {
        closed = true;
        await client.close();
        throw e;
      } finally {
        reading = false;
      }
    },
    close() {
      closed = true;
      cancelWait?.();
      return client.close();
    }
  };
  return connection;
}
function noraxonDevice(mapping, options) {
  const allowed = [
    "emg",
    "eeg",
    "ecg",
    "eog",
    "ppg",
    "eda",
    "temperature",
    "pressure",
    "bloodPressure",
    "respiration",
    "heartRate",
    "hrv",
    "oxygenSaturation",
    "accelerometer",
    "gyroscope",
    "magnetometer",
    "activity",
    "power"
  ];
  if (!mapping || typeof mapping !== "object" || Array.isArray(mapping))
    throw new NoraxonError("input");
  const entries = Object.entries(mapping).map(([key, channels]) => {
    if (!allowed.includes(key) || !Array.isArray(channels) || !channels.length || channels.length > 1024)
      throw new NoraxonError("input");
    const seen = /* @__PURE__ */ new Set();
    return [
      key,
      channels.map((c) => {
        integer(c?.index);
        if (seen.has(c.index) || typeof c.id !== "string" || !c.id.length || c.id.length > 4096 || typeof c.type !== "string" || !noraxonComponents(c.type))
          throw new NoraxonError("input");
        seen.add(c.index);
        return Object.freeze({ index: c.index, id: c.id, type: c.type });
      })
    ];
  });
  if (!entries.length) throw new NoraxonError("input");
  const pinned = { ...options, source: createSource(options.source) }, indices = new Map(
    entries.map(([key, selection]) => [
      key,
      new Set(selection.map((s) => s.index))
    ])
  ), routes = Object.fromEntries(
    entries.map(([key]) => [
      key,
      {
        read: (c) => c.read(),
        select: (r) => {
          const channels = r.channels.filter(
            (c) => indices.get(key).has(c.header.index)
          );
          return channels.length ? {
            metric: key,
            source: r.source,
            sequence: r.sequence,
            channels
          } : void 0;
        }
      }
    ])
  );
  return pullDevice({
    id: "noraxon:mr-http-v1",
    transport: "http",
    connect: async (_input, signal) => openNoraxon({ ...pinned, signal }),
    validate(c) {
      const headers = c.metadata().data.headers;
      for (const [, selection] of entries)
        for (const s of selection) {
          const h = headers.find((h2) => h2.index === s.index);
          if (!h || h.id !== s.id || h.type !== s.type)
            throw new NoraxonError("descriptor");
        }
    },
    routes
  });
}
export {
  NoraxonError,
  createNoraxonClient,
  noraxonDevice,
  noraxonHeaders,
  noraxonSamples,
  openNoraxon,
  parseNoraxonJson
};
