// src/integrations/webgazer/types.ts
var WebGazerError = class extends Error {
  constructor(code) {
    super("WebGazer " + code);
    this.code = code;
    this.name = "WebGazerError";
  }
  code;
};

// src/integrations/webgazer/codec.ts
function wgObject(value) {
  if (!value || typeof value !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(value)))
    throw new WebGazerError("format");
  const out = /* @__PURE__ */ Object.create(null);
  for (const key of Reflect.ownKeys(value)) {
    if (typeof key !== "string" || key === "__proto__" || key === "constructor" || key === "prototype")
      throw new WebGazerError("format");
    const d = Object.getOwnPropertyDescriptor(value, key);
    if (!d.enumerable || !("value" in d) || d.value === void 0)
      throw new WebGazerError("format");
    out[key] = d.value;
  }
  return out;
}
function exact(value, required, optional = []) {
  const v = wgObject(value);
  if (required.some((k) => !Object.hasOwn(v, k)) || Object.keys(v).some((k) => !required.includes(k) && !optional.includes(k)))
    throw new WebGazerError("format");
  return v;
}
function wgNumber(v, min = -Infinity, max = Infinity) {
  if (typeof v !== "number" || !Number.isFinite(v) || v < min || v > max)
    throw new WebGazerError("format");
  return v;
}
function nativeNumber(v) {
  if (typeof v !== "number") throw new WebGazerError("format");
  return v;
}
function integer(v, min, max) {
  const n = wgNumber(v, min, max);
  if (!Number.isSafeInteger(n)) throw new WebGazerError("format");
  return n;
}
function text(v, max = 2048) {
  if (typeof v !== "string" || !v.length || v.length > max || v.includes("\0"))
    throw new WebGazerError("format");
  return v;
}
function wgUrl(v, base) {
  try {
    const u = new URL(text(v), base);
    if (!["http:", "https:"].includes(u.protocol) || u.username || u.password)
      throw new WebGazerError("input");
    return u.href;
  } catch {
    throw new WebGazerError("input");
  }
}
function wgViewport(input) {
  const v = exact(input, ["width", "height", "devicePixelRatio"]);
  return {
    width: integer(v.width, 1, 32768),
    height: integer(v.height, 1, 32768),
    devicePixelRatio: wgNumber(v.devicePixelRatio, 0.01, 100)
  };
}
function wgTarget(input, viewport) {
  const v = exact(input, ["x", "y"], ["eventType"]);
  if (v.eventType !== void 0 && v.eventType !== "click" && v.eventType !== "move")
    throw new WebGazerError("input");
  return {
    x: wgNumber(v.x, 0, viewport.width),
    y: wgNumber(v.y, 0, viewport.height),
    eventType: v.eventType ?? "click"
  };
}
function jsonCopy(v, depth = 0, budget = { nodes: 0 }) {
  if (++budget.nodes > 512 || depth > 8) throw new WebGazerError("capacity");
  if (v === null || typeof v === "boolean") return v;
  if (typeof v === "number") return wgNumber(v);
  if (typeof v === "string") {
    if (v.length > 2048 || v.includes("\0")) throw new WebGazerError("input");
    return v;
  }
  if (Array.isArray(v))
    return array(v, 64).map((x) => jsonCopy(x, depth + 1, budget));
  return Object.fromEntries(
    Object.entries(wgObject(v)).map(([k, x]) => [
      k,
      jsonCopy(x, depth + 1, budget)
    ])
  );
}
function webGazerConfig(input) {
  const v = exact(
    input,
    ["source", "runtime"],
    [
      "regression",
      "applyKalmanFilter",
      "video",
      "bootstrapUrl",
      "frameUrl",
      "timeoutMs",
      "closeTimeoutMs",
      "maxResultBytes",
      "maxInputPixels",
      "signal"
    ]
  ), s = exact(v.source, [
    "targetUserId",
    "connectionId",
    "deviceId",
    "transport"
  ]), runtime = exact(v.runtime, ["scriptUrl", "solutionPath"]);
  const source = {
    targetUserId: text(s.targetUserId, 256),
    connectionId: text(s.connectionId, 256),
    deviceId: text(s.deviceId, 256),
    transport: text(s.transport, 256)
  };
  if (source.transport !== "browser") throw new WebGazerError("input");
  const regression = v.regression ?? "ridge", filter = v.applyKalmanFilter ?? false;
  if (!["ridge", "weightedRidge"].includes(regression) || typeof filter !== "boolean")
    throw new WebGazerError("input");
  const base = typeof document !== "undefined" ? document.baseURI : void 0;
  const url = (x) => wgUrl(x instanceof URL ? x.href : x, base);
  if (v.bootstrapUrl !== void 0 && v.frameUrl !== void 0)
    throw new WebGazerError("input");
  const video = jsonCopy(
    v.video ?? {
      width: { ideal: 640 },
      height: { ideal: 480 },
      frameRate: { ideal: 10, max: 15 },
      facingMode: "user"
    }
  );
  wgObject(video);
  if (v.signal !== void 0 && !(v.signal instanceof AbortSignal))
    throw new WebGazerError("input");
  return {
    source,
    signal: v.signal,
    bootstrapUrl: v.bootstrapUrl === void 0 ? void 0 : url(v.bootstrapUrl),
    frameUrl: v.frameUrl === void 0 ? void 0 : url(v.frameUrl),
    profile: {
      kind: "webcam-gaze-estimate",
      sdkContract: "webgazer@3.5.3",
      observedSdkVersion: null,
      runtime: {
        scriptUrl: url(runtime.scriptUrl),
        solutionPath: url(runtime.solutionPath)
      },
      regression,
      applyKalmanFilter: filter,
      persistence: false,
      automaticMouseCalibration: false,
      inference: "one-per-demand-after-one-startup-warmup",
      coordinateSpace: "css-viewport-pixels",
      confidenceAvailable: false,
      video,
      limits: {
        timeoutMs: integer(v.timeoutMs ?? 3e4, 100, 12e4),
        closeTimeoutMs: integer(v.closeTimeoutMs ?? 1e3, 10, 5e3),
        maxResultBytes: integer(v.maxResultBytes ?? 8388608, 1024, 67108864),
        maxInputPixels: integer(v.maxInputPixels ?? 2073600, 1, 16777216)
      }
    }
  };
}
function array(v, max) {
  if (!Array.isArray(v) || Object.getPrototypeOf(v) !== Array.prototype || v.length > max)
    throw new WebGazerError("capacity");
  for (let i = 0; i < v.length; i++) {
    const d = Object.getOwnPropertyDescriptor(v, String(i));
    if (!d || !("value" in d)) throw new WebGazerError("format");
  }
  if (Reflect.ownKeys(v).length !== v.length + 1)
    throw new WebGazerError("format");
  return v;
}
function snapshotWebGazerFrame(input, maxBytes = 8388608, copy = true) {
  const v = exact(input, [
    "prediction",
    "elapsedTimeMs",
    "trackerPositions",
    "calibration"
  ]), budget = { bytes: 128, max: integer(maxBytes, 1024, 67108864) };
  function add(n) {
    budget.bytes += n;
    if (budget.bytes > budget.max) throw new WebGazerError("capacity");
  }
  const point = (p) => {
    const o = exact(p, ["x", "y"]);
    add(16);
    return { x: nativeNumber(o.x), y: nativeNumber(o.y) };
  };
  const prediction = v.prediction === null ? null : (() => {
    const p = exact(v.prediction, ["x", "y", "eyeFeatures", "all"]);
    return {
      x: nativeNumber(p.x),
      y: nativeNumber(p.y),
      eyeFeatures: eyes(p.eyeFeatures, budget, copy),
      all: array(p.all, 1).map((a) => a === null ? null : point(a))
    };
  })();
  const trackerPositions = v.trackerPositions === null ? null : array(v.trackerPositions, 478).map((p) => {
    const a = array(p, 3);
    if (a.length !== 3) throw new WebGazerError("format");
    add(24);
    return a.map((x) => nativeNumber(x));
  });
  const calibration = v.calibration === null ? null : (() => {
    const c = exact(v.calibration, [
      "target",
      "recordRequested",
      "clickRowsBefore",
      "clickRowsAfter"
    ]), t = exact(c.target, ["x", "y", "eventType"]);
    if (c.recordRequested !== true || !["click", "move"].includes(t.eventType))
      throw new WebGazerError("format");
    return {
      target: {
        x: wgNumber(t.x),
        y: wgNumber(t.y),
        eventType: t.eventType
      },
      recordRequested: true,
      clickRowsBefore: integer(c.clickRowsBefore, 0, 50),
      clickRowsAfter: integer(c.clickRowsAfter, 0, 50)
    };
  })();
  return {
    prediction,
    elapsedTimeMs: wgNumber(v.elapsedTimeMs, 0),
    trackerPositions,
    calibration
  };
}
function eyes(input, budget, copy) {
  const v = exact(input, ["left", "right"]);
  function eye(input2) {
    const e = exact(input2, ["patch", "imagex", "imagey", "width", "height"]), width = integer(e.width, 1, 8192), height = integer(e.height, 1, 8192);
    const native = typeof ImageData !== "undefined" && input2 !== null && e.patch instanceof ImageData;
    if (native && ["width", "height", "colorSpace"].some(
      (k) => Object.hasOwn(e.patch, k)
    ))
      throw new WebGazerError("format");
    const p = native ? Object.fromEntries(
      ["width", "height", "data", "colorSpace"].map((k) => [
        k,
        (() => {
          const d = Object.getOwnPropertyDescriptor(e.patch, k);
          if (d && !("value" in d)) throw new WebGazerError("format");
          return d ? d.value : Object.getOwnPropertyDescriptor(
            ImageData.prototype,
            k
          )?.get?.call(e.patch);
        })()
      ])
    ) : exact(e.patch, ["width", "height", "data"], ["colorSpace"]);
    const pw = integer(p.width, 1, 8192), ph = integer(p.height, 1, 8192), data = p.data;
    if (pw !== width || ph !== height || !(data instanceof Uint8ClampedArray) || Object.getPrototypeOf(data) !== Uint8ClampedArray.prototype || ["buffer", "byteLength", "byteOffset", "length"].some(
      (k) => Object.hasOwn(data, k)
    ))
      throw new WebGazerError("format");
    const proto = Object.getPrototypeOf(Uint8ClampedArray.prototype), get = (k) => Object.getOwnPropertyDescriptor(proto, k).get.call(data), buffer = get("buffer"), offset = get("byteOffset"), length = get("byteLength");
    if (!(buffer instanceof ArrayBuffer) || Object.getPrototypeOf(buffer) !== ArrayBuffer.prototype || Object.hasOwn(buffer, "byteLength") || length !== width * height * 4)
      throw new WebGazerError("format");
    if (!copy && (offset !== 0 || buffer.byteLength !== length))
      throw new WebGazerError("format");
    budget.bytes += length + 64;
    if (budget.bytes > budget.max) throw new WebGazerError("capacity");
    const cs = p.colorSpace;
    if (cs !== void 0 && cs !== "srgb" && cs !== "display-p3")
      throw new WebGazerError("format");
    return {
      imagex: wgNumber(e.imagex),
      imagey: wgNumber(e.imagey),
      width,
      height,
      patch: {
        width,
        height,
        data: copy ? new Uint8ClampedArray(buffer, offset, length).slice() : data,
        ...cs === void 0 ? {} : { colorSpace: cs }
      }
    };
  }
  return { left: eye(v.left), right: eye(v.right) };
}
function snapshotWebGazerCalibration(input, maxBytes = 8388608, copy = true) {
  const budget = { bytes: 64, max: integer(maxBytes, 1024, 67108864) };
  return array(input, 50).map((item) => {
    const v = exact(item, ["eyes", "screenPos", "type"]), p = array(v.screenPos, 2);
    if (v.type !== "click" || p.length !== 2) throw new WebGazerError("format");
    return {
      eyes: eyes(v.eyes, budget, copy),
      screenPos: [wgNumber(p[0]), wgNumber(p[1])],
      type: "click"
    };
  });
}

// src/integrations/webgazer/client.ts
function createWebGazer(input) {
  const config = webGazerConfig(input), profile = config.profile, source = Object.freeze(config.source);
  if (typeof document === "undefined" || typeof window === "undefined" || !document.body || typeof MessageChannel === "undefined" || !window.isSecureContext)
    throw new WebGazerError("unsupported");
  const origin = window.location.origin;
  if (config.frameUrl && new URL(config.frameUrl).origin !== origin)
    throw new WebGazerError("input");
  let closed = false, lastFailure, closePromise, port;
  let nextId = 0, busy = false, sequence = 0, submitted = 0, completed = 0, connected = false;
  const pending = /* @__PURE__ */ new Map();
  const frame = document.createElement("iframe");
  frame.title = "Health-codec owned WebGazer runtime";
  frame.setAttribute("aria-hidden", "true");
  frame.tabIndex = -1;
  frame.allow = "camera; autoplay";
  Object.assign(frame.style, {
    position: "fixed",
    left: "-100000px",
    top: "0",
    border: "0",
    opacity: "0",
    pointerEvents: "none"
  });
  function viewport() {
    const v = wgViewport({
      width: window.innerWidth,
      height: window.innerHeight,
      devicePixelRatio: window.devicePixelRatio
    });
    frame.style.width = v.width + "px";
    frame.style.height = v.height + "px";
    return v;
  }
  viewport();
  let resolveReady, rejectReady;
  const ready = new Promise((resolve, reject) => {
    resolveReady = resolve;
    rejectReady = reject;
  });
  void ready.catch(() => {
  });
  const errors = [
    "input",
    "format",
    "capacity",
    "unsupported",
    "backend",
    "busy",
    "closed",
    "aborted",
    "deadline"
  ];
  const error = (e) => e instanceof WebGazerError ? e : new WebGazerError("backend");
  const check = () => {
    if (closed) throw lastFailure ?? new WebGazerError("closed");
  };
  function fail(e) {
    lastFailure ??= error(e);
    void close();
  }
  function request(op, extra = {}, timeout = profile.limits.timeoutMs) {
    if (!port) return Promise.reject(new WebGazerError("closed"));
    const id = nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(id);
        const e = new WebGazerError("deadline");
        reject(e);
        if (op !== "close") fail(e);
      }, timeout);
      pending.set(id, { resolve, reject, timer });
      try {
        port.postMessage({ id, op, ...extra });
      } catch (e) {
        clearTimeout(timer);
        pending.delete(id);
        reject(error(e));
        if (op !== "close") fail(e);
      }
    });
  }
  function receive(event) {
    try {
      const v = wgObject(event.data), id = v.id;
      if (!Number.isSafeInteger(id) || Object.keys(v).length !== 2 || !("value" in v || "error" in v))
        throw new WebGazerError("format");
      const p = pending.get(id);
      if (!p) {
        if (closed) return;
        throw new WebGazerError("format");
      }
      if ("error" in v && !errors.includes(v.error))
        throw new WebGazerError("format");
      clearTimeout(p.timer);
      pending.delete(id);
      if ("error" in v)
        p.reject(new WebGazerError(v.error));
      else p.resolve(v.value);
    } catch (e) {
      fail(e);
    }
  }
  const available = (event) => {
    if (closed || connected || event.source !== frame.contentWindow || event.origin !== origin || event.data !== "health-codec:webgazer:available")
      return;
    connected = true;
    window.removeEventListener("message", available);
    const channel = new MessageChannel();
    port = channel.port1;
    port.onmessage = receive;
    port.onmessageerror = () => fail(new WebGazerError("format"));
    port.start();
    try {
      frame.contentWindow.postMessage(
        "health-codec:webgazer:connect",
        origin,
        [channel.port2]
      );
      const init = {
        source,
        runtime: profile.runtime,
        regression: profile.regression,
        applyKalmanFilter: profile.applyKalmanFilter,
        video: profile.video,
        ...profile.limits
      };
      void request("init", { config: init }).then((v) => {
        if (v !== null) throw new WebGazerError("format");
        check();
        clearTimeout(startupTimer);
        resolveReady();
      }, fail).catch(fail);
    } catch (e) {
      channel.port2.close();
      fail(e);
    }
  };
  const abort = () => fail(new WebGazerError("aborted")), onFrameError = () => fail(new WebGazerError("backend"));
  const startupTimer = setTimeout(
    () => fail(new WebGazerError("deadline")),
    profile.limits.timeoutMs
  );
  function close() {
    if (closePromise) return closePromise;
    closed = true;
    clearTimeout(startupTimer);
    rejectReady(lastFailure ?? new WebGazerError("closed"));
    config.signal?.removeEventListener("abort", abort);
    window.removeEventListener("message", available);
    frame.removeEventListener("error", onFrameError);
    for (const p of pending.values()) {
      clearTimeout(p.timer);
      p.reject(lastFailure ?? new WebGazerError("closed"));
    }
    pending.clear();
    closePromise = (async () => {
      let acknowledged = false, cameraTracksStopped = null, runtimeEndCalled = null, frameRemoved = false;
      if (port)
        try {
          const v = wgObject(
            await request("close", {}, profile.limits.closeTimeoutMs)
          );
          if (Object.keys(v).length !== 2 || typeof v.cameraTracksStopped !== "boolean" || typeof v.runtimeEndCalled !== "boolean")
            throw new WebGazerError("format");
          cameraTracksStopped = v.cameraTracksStopped;
          runtimeEndCalled = v.runtimeEndCalled;
          acknowledged = true;
        } catch (e) {
          lastFailure ??= error(e);
        }
      try {
        frame.remove();
        frameRemoved = !frame.isConnected;
      } catch {
        lastFailure ??= new WebGazerError("backend");
      }
      port?.close();
      port = void 0;
      return {
        forced: !acknowledged || !frameRemoved || cameraTracksStopped !== true,
        frameRemoved,
        cameraTracksStopped,
        runtimeEndCalled,
        ...lastFailure ? { failure: { code: lastFailure.code } } : {}
      };
    })();
    return closePromise;
  }
  async function exclusive(op) {
    check();
    if (busy) throw new WebGazerError("busy");
    busy = true;
    try {
      await ready;
      check();
      return await op();
    } catch (e) {
      if (!["input", "busy"].includes(error(e).code)) fail(e);
      throw error(e);
    } finally {
      busy = false;
    }
  }
  const read = async (target) => {
    check();
    if (busy) throw new WebGazerError("busy");
    const v = viewport(), t = target === void 0 ? void 0 : wgTarget(target, v);
    return exclusive(async () => {
      submitted++;
      const raw = await request(t ? "calibrate" : "read", {
        viewport: v,
        ...t ? { target: t } : {}
      });
      check();
      const native = snapshotWebGazerFrame(
        raw,
        profile.limits.maxResultBytes,
        false
      );
      completed++;
      return {
        ...native,
        source,
        kind: "webcam-gaze-estimate",
        sequence: sequence++,
        clockId: "webgazer-begin-ms",
        receivedTimeMs: performance.now(),
        viewport: v
      };
    });
  };
  window.addEventListener("message", available);
  frame.addEventListener("error", onFrameError);
  config.signal?.addEventListener("abort", abort, { once: true });
  if (config.signal?.aborted) abort();
  else
    try {
      if (config.frameUrl) frame.src = config.frameUrl;
      else {
        const url = config.bootstrapUrl ?? new URL("./webgazer-frame.js", import.meta.url).href, literal = JSON.stringify(url).replaceAll("<", "\\u003c");
        frame.srcdoc = '<!doctype html><meta charset="utf-8"><title>WebGazer runtime</title><script type="module">import {serveWebGazerFrame} from ' + literal + ";serveWebGazerFrame();<\/script>";
      }
      document.body.append(frame);
    } catch (e) {
      fail(e);
    }
  return Object.freeze({
    source,
    ready,
    get closed() {
      return closed;
    },
    get lastFailure() {
      return lastFailure;
    },
    getCurrentPrediction: read,
    recordScreenPosition: (t) => read(t),
    getCalibrationData: () => exclusive(
      async () => snapshotWebGazerCalibration(
        await request("calibration"),
        profile.limits.maxResultBytes,
        false
      )
    ),
    resetCalibration: () => exclusive(async () => {
      if (await request("reset") !== null)
        throw new WebGazerError("format");
    }),
    metadata: () => structuredClone(profile),
    stats: () => Object.freeze({ submitted, completed, pending: busy }),
    close
  });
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

// src/integrations/webgazer/device.ts
function webGazerDevice(input) {
  const c = webGazerConfig(input), o = {
    source: c.source,
    runtime: c.profile.runtime,
    regression: c.profile.regression,
    applyKalmanFilter: c.profile.applyKalmanFilter,
    video: c.profile.video,
    ...c.profile.limits,
    ...c.bootstrapUrl ? { bootstrapUrl: c.bootstrapUrl } : {},
    ...c.frameUrl ? { frameUrl: c.frameUrl } : {}
  };
  if ("signal" in wgObject(input)) throw new WebGazerError("input");
  return pullDevice({
    id: "webgazer:" + c.source.deviceId,
    transport: "browser",
    connect: (setup, signal) => {
      if (setup !== void 0 && Reflect.ownKeys(wgObject(setup)).length)
        throw new WebGazerError("input");
      return createWebGazer({ ...o, signal });
    },
    routes: {
      gaze: {
        // Respect a native calibration/prediction lease. The common reader uses its
        // existing bounded empty-pull backoff;never fault-close somebody else's cycle.
        read: (c2) => c2.stats().pending ? Promise.resolve(null) : c2.getCurrentPrediction(),
        select: (r) => "profile" in r ? void 0 : r
      },
      profile: {
        readerKey: "profile",
        read: async (c2) => ({ profile: c2.metadata() }),
        select: (r) => "profile" in r ? r.profile : void 0
      }
    }
  });
}
export {
  WebGazerError,
  createWebGazer,
  snapshotWebGazerCalibration,
  snapshotWebGazerFrame,
  webGazerConfig,
  webGazerDevice
};
