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
function wgTransfers(value) {
  const out = /* @__PURE__ */ new Set();
  function visit(v) {
    if (v instanceof Uint8ClampedArray) {
      out.add(v.buffer);
      return;
    }
    if (Array.isArray(v)) v.forEach(visit);
    else if (v && typeof v === "object") Object.values(v).forEach(visit);
  }
  visit(value);
  return [...out];
}

// src/integrations/webgazer/engine.ts
function webGazerEngine(sdk, profile, env) {
  let closed = false, busy = false, started = false, inflight, closePromise;
  let callback;
  const check = () => {
    if (closed) throw new WebGazerError("closed");
  };
  sdk.setGazeListener((data, time) => {
    try {
      if (!closed) callback?.(data, time);
    } finally {
      sdk.pause();
      sdk.removeMouseEventListeners();
    }
  });
  async function cycle(start, target) {
    let native, failure, seen = false;
    callback = (prediction, time) => {
      if (seen) {
        failure = new WebGazerError("format");
        return;
      }
      seen = true;
      try {
        const pixels = env.cameraPixels();
        if (!Number.isSafeInteger(pixels) || pixels < 1 || pixels > profile.limits.maxInputPixels)
          throw new WebGazerError("capacity");
        const models = sdk.getRegression();
        if (models.length !== 1) throw new WebGazerError("unsupported");
        let calibration = null;
        if (target) {
          const before = models[0].getData().length;
          sdk.recordScreenPosition(target.x, target.y, target.eventType);
          calibration = {
            target,
            recordRequested: true,
            clickRowsBefore: before,
            clickRowsAfter: models[0].getData().length
          };
        }
        if (!start)
          native = snapshotWebGazerFrame(
            {
              prediction,
              elapsedTimeMs: time,
              trackerPositions: sdk.getTracker().getPositions(),
              calibration
            },
            profile.limits.maxResultBytes
          );
        else wgNumber(time, 0);
      } catch (e) {
        failure = e;
      }
    };
    try {
      await (start ? sdk.begin(() => {
      }) : sdk.resume());
      check();
      if (failure) throw failure;
      if (!seen) throw new WebGazerError("backend");
      return native;
    } finally {
      callback = void 0;
      sdk.pause();
      sdk.removeMouseEventListeners();
      env.cancelAnimationFrames();
    }
  }
  async function exclusive(fn) {
    check();
    if (busy) throw new WebGazerError("busy");
    busy = true;
    const p = Promise.resolve().then(fn);
    inflight = p;
    try {
      return await p;
    } finally {
      busy = false;
      inflight = void 0;
    }
  }
  return {
    start: () => exclusive(async () => {
      if (started) throw new WebGazerError("busy");
      started = true;
      sdk.params.faceMeshSolutionPath = profile.runtime.solutionPath;
      sdk.params.camConstraints = {
        video: structuredClone(profile.video),
        audio: false
      };
      sdk.params.showVideo = false;
      sdk.params.showVideoPreview = false;
      sdk.params.showFaceOverlay = false;
      sdk.params.showFaceFeedbackBox = false;
      sdk.params.showGazeDot = false;
      sdk.params.storingPoints = false;
      sdk.saveDataAcrossSessions(false);
      sdk.applyKalmanFilter(profile.applyKalmanFilter);
      sdk.setRegression(profile.regression);
      await cycle(true);
    }),
    read: (target) => exclusive(async () => {
      if (!started) throw new WebGazerError("backend");
      return cycle(false, target);
    }),
    calibration: () => exclusive(async () => {
      const models = sdk.getRegression();
      if (models.length !== 1) throw new WebGazerError("unsupported");
      return snapshotWebGazerCalibration(
        models[0].getData(),
        profile.limits.maxResultBytes
      );
    }),
    reset: () => exclusive(async () => {
      sdk.getRegression().forEach((r) => r.init());
    }),
    close() {
      if (closePromise) return closePromise;
      closed = true;
      const stopped = env.stopTracks();
      closePromise = (async () => {
        try {
          await inflight;
        } catch {
        }
        sdk.pause();
        sdk.removeMouseEventListeners();
        sdk.clearGazeListener();
        env.cancelAnimationFrames();
        let ended = false;
        try {
          sdk.end();
          ended = true;
        } catch {
        }
        return {
          cameraTracksStopped: env.stopTracks() && stopped,
          runtimeEndCalled: ended
        };
      })();
      return closePromise;
    }
  };
}

// src/integrations/webgazer/frame.ts
var served = /* @__PURE__ */ new WeakSet();
function serveWebGazerFrame() {
  if (typeof window === "undefined" || window.parent === window || served.has(window))
    throw new WebGazerError("unsupported");
  served.add(window);
  let port, engine, closing = false, loading;
  let maxInputPixels = 2073600;
  const tracks = /* @__PURE__ */ new Set(), rafs = /* @__PURE__ */ new Set(), originalRaf = window.requestAnimationFrame.bind(window), originalCancel = window.cancelAnimationFrame.bind(window);
  window.requestAnimationFrame = (callback) => {
    const id = originalRaf((time) => {
      rafs.delete(id);
      callback(time);
    });
    rafs.add(id);
    return id;
  };
  window.cancelAnimationFrame = (id) => {
    rafs.delete(id);
    originalCancel(id);
  };
  const cancelAnimationFrames = () => {
    for (const id of rafs) originalCancel(id);
    rafs.clear();
  };
  const stopTracks = () => {
    let ok = true;
    for (const track of tracks) {
      try {
        track.stop();
      } catch {
        ok = false;
      }
      tracks.delete(track);
    }
    return ok;
  };
  const media = navigator.mediaDevices;
  if (media?.getUserMedia) {
    const original = media.getUserMedia.bind(media);
    media.getUserMedia = async (constraints) => {
      const stream = await original(constraints);
      for (const track of stream.getTracks()) tracks.add(track);
      if (closing) {
        stopTracks();
        throw new WebGazerError("closed");
      }
      for (const track of stream.getVideoTracks()) {
        const { width, height } = track.getSettings();
        if (width !== void 0 && height !== void 0 && width * height > maxInputPixels) {
          stopTracks();
          throw new WebGazerError("capacity");
        }
      }
      return stream;
    };
  }
  const send = (id, value) => port?.postMessage({ id, value }, wgTransfers(value));
  const fail = (id, e) => port?.postMessage({
    id,
    error: e instanceof WebGazerError ? e.code : "backend"
  });
  let lastId = -1;
  const receive = async (event) => {
    let id = -1;
    try {
      const v = wgObject(event.data);
      id = v.id;
      if (!Number.isSafeInteger(id) || id <= lastId || Object.keys(v).some(
        (k) => !["id", "op", "config", "viewport", "target"].includes(k)
      ))
        throw new WebGazerError("format");
      lastId = id;
      if (v.op === "close") {
        if (closing) throw new WebGazerError("closed");
        closing = true;
        stopTracks();
        if (loading) await loading.catch(() => {
        });
        const report = engine ? await engine.close() : { cameraTracksStopped: stopTracks(), runtimeEndCalled: false };
        cancelAnimationFrames();
        send(id, report);
        port?.close();
        return;
      }
      if (closing) throw new WebGazerError("closed");
      if (v.op === "init") {
        if (loading) throw new WebGazerError("busy");
        loading = (async () => {
          const c = webGazerConfig(v.config);
          maxInputPixels = c.profile.limits.maxInputPixels;
          await new Promise((resolve, reject) => {
            const script = document.createElement("script");
            script.src = c.profile.runtime.scriptUrl;
            script.onload = () => resolve();
            script.onerror = () => reject(new WebGazerError("backend"));
            document.head.append(script);
          });
          if (closing) return;
          const sdk = window.webgazer;
          if (!sdk || ![
            "begin",
            "resume",
            "pause",
            "end",
            "setGazeListener",
            "clearGazeListener",
            "removeMouseEventListeners",
            "setRegression",
            "saveDataAcrossSessions",
            "applyKalmanFilter",
            "recordScreenPosition",
            "getTracker",
            "getRegression"
          ].every(
            (k) => typeof sdk[k] === "function"
          ))
            throw new WebGazerError("unsupported");
          engine = webGazerEngine(sdk, c.profile, {
            cancelAnimationFrames,
            stopTracks,
            cameraPixels: () => {
              const video = document.getElementById(
                sdk.params.videoElementId
              );
              return (video?.videoWidth ?? 0) * (video?.videoHeight ?? 0);
            }
          });
          await engine.start();
        })();
        await loading;
        if (!closing) send(id, null);
        return;
      }
      if (!engine || !loading) throw new WebGazerError("backend");
      await loading;
      if (v.op === "read" || v.op === "calibrate") {
        const viewport = wgViewport(v.viewport);
        if (viewport.width !== window.innerWidth || viewport.height !== window.innerHeight)
          throw new WebGazerError("format");
        const target = v.op === "calibrate" ? wgTarget(v.target, viewport) : void 0;
        const result = await engine.read(target);
        if (!closing) send(id, result);
      } else if (v.op === "calibration") send(id, await engine.calibration());
      else if (v.op === "reset") {
        await engine.reset();
        send(id, null);
      } else throw new WebGazerError("unsupported");
    } catch (e) {
      if (!closing) fail(id, e);
    }
  };
  const connect = (event) => {
    if (port || event.source !== window.parent || event.origin !== window.location.origin && event.origin !== new URL(document.baseURI).origin || event.data !== "health-codec:webgazer:connect" || event.ports.length !== 1)
      return;
    port = event.ports[0];
    window.removeEventListener("message", connect);
    port.onmessage = receive;
    port.start();
  };
  window.addEventListener("message", connect);
  window.addEventListener(
    "pagehide",
    () => {
      closing = true;
      stopTracks();
      cancelAnimationFrames();
      port?.close();
    },
    { once: true }
  );
  window.parent.postMessage(
    "health-codec:webgazer:available",
    new URL(document.baseURI).origin
  );
}
export {
  serveWebGazerFrame
};
