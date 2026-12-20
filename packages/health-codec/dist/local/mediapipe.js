// src/integrations/mediapipe/types.ts
var MediaPipeError = class extends Error {
  constructor(code) {
    super("MediaPipe " + code);
    this.code = code;
    this.name = "MediaPipeError";
  }
  code;
};

// src/integrations/mediapipe/codec.ts
function mpView(v, type) {
  if (!(v instanceof type) || Object.getPrototypeOf(v) !== type.prototype || ["buffer", "byteLength", "byteOffset", "length"].some(
    (k) => Object.getOwnPropertyDescriptor(v, k)
  ))
    throw new MediaPipeError("format");
  if (!(v.buffer instanceof ArrayBuffer) || Object.getOwnPropertyDescriptor(v.buffer, "byteLength"))
    throw new MediaPipeError("format");
  return v;
}
function mpObject(v, allowed) {
  if (!v || typeof v !== "object" || Array.isArray(v) || ![Object.prototype, null].includes(Object.getPrototypeOf(v)))
    throw new MediaPipeError("format");
  const out = /* @__PURE__ */ Object.create(null);
  for (const key of Reflect.ownKeys(v)) {
    const d = Object.getOwnPropertyDescriptor(v, key);
    if (typeof key !== "string" || !d.enumerable || !("value" in d) || d.value === void 0 || allowed && !allowed.includes(key))
      throw new MediaPipeError("format");
    out[key] = d.value;
  }
  return out;
}
function mpArray(v, max) {
  if (!Array.isArray(v) || v.length > max || Reflect.ownKeys(v).length !== v.length + 1)
    throw new MediaPipeError("capacity");
  return Array.from({ length: v.length }, (_, i) => {
    const d = Object.getOwnPropertyDescriptor(v, String(i));
    if (!d?.enumerable || !("value" in d)) throw new MediaPipeError("format");
    return d.value;
  });
}
function mpInt(v, min, max) {
  if (typeof v !== "number" || !Number.isSafeInteger(v) || v < min || v > max)
    throw new MediaPipeError("input");
  return v;
}
function mpNumber(v) {
  if (typeof v !== "number") throw new MediaPipeError("format");
  return v;
}
function mpText(v, max = 4096) {
  if (typeof v !== "string" || v.length > max)
    throw new MediaPipeError("format");
  return v;
}
var taskKeys = {
  pose: [
    "numPoses",
    "minPoseDetectionConfidence",
    "minPosePresenceConfidence",
    "minTrackingConfidence",
    "outputSegmentationMasks"
  ],
  hand: [
    "numHands",
    "minHandDetectionConfidence",
    "minHandPresenceConfidence",
    "minTrackingConfidence"
  ],
  face: [
    "numFaces",
    "minFaceDetectionConfidence",
    "minFacePresenceConfidence",
    "minTrackingConfidence",
    "outputFaceBlendshapes",
    "outputFacialTransformationMatrixes"
  ],
  holistic: [
    "minFaceDetectionConfidence",
    "minFaceSuppressionThreshold",
    "minFacePresenceConfidence",
    "outputFaceBlendshapes",
    "minPoseDetectionConfidence",
    "minPoseSuppressionThreshold",
    "minPosePresenceConfidence",
    "outputPoseSegmentationMasks",
    "minHandLandmarksConfidence"
  ],
  gesture: [
    "numHands",
    "minHandDetectionConfidence",
    "minHandPresenceConfidence",
    "minTrackingConfidence",
    "cannedGesturesClassifierOptions",
    "customGesturesClassifierOptions"
  ]
};
var uri = (value) => {
  const u = new URL(
    mpText(value),
    typeof location === "object" ? location.href : import.meta.url
  );
  if (!["http:", "https:"].includes(u.protocol) || u.username || u.password)
    throw new MediaPipeError("input");
  return u.href;
};
function classifier(v) {
  const o = mpObject(v, [
    "displayNamesLocale",
    "maxResults",
    "scoreThreshold",
    "categoryAllowlist",
    "categoryDenylist"
  ]);
  for (const [k, v2] of Object.entries(o)) {
    if (k === "displayNamesLocale") mpText(v2, 64);
    else if (k === "maxResults") {
      if (v2 !== -1) mpInt(v2, 1, 4096);
    } else if (k === "scoreThreshold") {
      if (typeof v2 !== "number" || !Number.isFinite(v2) || v2 < 0 || v2 > 1)
        throw new MediaPipeError("input");
    } else o[k] = mpArray(v2, 256).map((v3) => mpText(v3, 1024));
  }
  if (o.categoryAllowlist?.length && o.categoryDenylist?.length)
    throw new MediaPipeError("input");
  return Object.freeze(o);
}
function mediaPipeConfig(input) {
  try {
    const o = mpObject(input, [
      "source",
      "task",
      "runtime",
      "options",
      "runningMode",
      "clockId",
      "maxInputPixels",
      "maxResultBytes",
      "timeoutMs",
      "closeTimeoutMs",
      "workerUrl",
      "workerFactory",
      "signal"
    ]);
    if (!Object.hasOwn(taskKeys, String(o.task)))
      throw new MediaPipeError("input");
    const task = o.task;
    const r = mpObject(o.runtime, [
      "moduleUrl",
      "wasmRoot",
      "modelAssetPath",
      "delegate"
    ]);
    const delegate = r.delegate ?? "CPU";
    if (delegate !== "CPU" && delegate !== "GPU")
      throw new MediaPipeError("input");
    const options = mpObject(o.options ?? {}, taskKeys[task]);
    for (const [key, value] of Object.entries(options)) {
      if (key.startsWith("num")) mpInt(value, 1, 16);
      else if (key.startsWith("output")) {
        if (typeof value !== "boolean") throw new MediaPipeError("input");
      } else if (key.endsWith("ClassifierOptions"))
        options[key] = classifier(value);
      else if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 1)
        throw new MediaPipeError("input");
    }
    const mode = o.runningMode ?? "VIDEO", clock = mpText(o.clockId ?? "input-ms", 256);
    if (!clock || !["VIDEO", "IMAGE"].includes(mode))
      throw new MediaPipeError("input");
    const source = mpObject(o.source, [
      "targetUserId",
      "connectionId",
      "deviceId",
      "transport"
    ]);
    if (Object.keys(source).length !== 4 || Object.values(source).some((v) => !mpText(v, 2048).trim()) || source.transport !== "browser")
      throw new MediaPipeError("input");
    if (o.workerFactory !== void 0 && typeof o.workerFactory !== "function")
      throw new MediaPipeError("input");
    if (o.workerUrl !== void 0 && typeof o.workerUrl !== "string" && !(o.workerUrl instanceof URL))
      throw new MediaPipeError("input");
    if (o.signal !== void 0 && !(o.signal instanceof AbortSignal))
      throw new MediaPipeError("input");
    return Object.freeze({
      kind: "model-inference",
      task,
      sdkContract: "@mediapipe/tasks-vision@1.2.0",
      observedSdkVersion: null,
      runtime: Object.freeze({
        moduleUrl: uri(r.moduleUrl),
        wasmRoot: uri(r.wasmRoot),
        modelAssetPath: uri(r.modelAssetPath),
        delegate
      }),
      runningMode: mode,
      clockId: clock,
      options: Object.freeze(options),
      limits: Object.freeze({
        maxInputPixels: mpInt(o.maxInputPixels ?? 2073600, 1, 16777216),
        maxResultBytes: mpInt(o.maxResultBytes ?? 16777216, 1024, 67108864),
        timeoutMs: mpInt(o.timeoutMs ?? 3e4, 1, 12e4),
        closeTimeoutMs: mpInt(o.closeTimeoutMs ?? 1e3, 1, 5e3)
      })
    });
  } catch {
    throw new MediaPipeError("input");
  }
}
function mpSource(input) {
  const o = mpObject(input, [
    "targetUserId",
    "connectionId",
    "deviceId",
    "transport"
  ]);
  return Object.freeze({ ...o });
}
var schemas = {
  pose: ["landmarks", "worldLandmarks", "segmentationMasks"],
  hand: ["landmarks", "worldLandmarks", "handedness", "handednesses"],
  face: ["faceLandmarks", "faceBlendshapes", "facialTransformationMatrixes"],
  holistic: [
    "faceLandmarks",
    "faceBlendshapes",
    "poseLandmarks",
    "poseWorldLandmarks",
    "poseSegmentationMasks",
    "leftHandLandmarks",
    "leftHandWorldLandmarks",
    "rightHandLandmarks",
    "rightHandWorldLandmarks"
  ],
  gesture: [
    "landmarks",
    "worldLandmarks",
    "handedness",
    "handednesses",
    "gestures"
  ]
};
function snapshotMediaPipeResult(profile, input, native = false) {
  let bytes = 1024, landmarks = 0, categories = 0;
  const spend = (n) => {
    bytes += n;
    if (bytes > profile.limits.maxResultBytes)
      throw new MediaPipeError("capacity");
  };
  const record = (v, allowed) => {
    if (!native) return mpObject(v, allowed);
    if (!v || typeof v !== "object") throw new MediaPipeError("format");
    const o = {};
    for (const key of Reflect.ownKeys(v)) {
      const d = Object.getOwnPropertyDescriptor(v, key);
      if (typeof key !== "string" || !allowed.includes(key) || !("value" in d))
        throw new MediaPipeError("format");
      if (d.value !== void 0) o[key] = d.value;
    }
    return o;
  };
  const point = (v) => {
    const o = record(v, ["x", "y", "z", "visibility", "presence"]);
    for (const k of ["x", "y", "z"]) mpNumber(o[k]);
    for (const k of ["visibility", "presence"]) if (k in o) mpNumber(o[k]);
    if (++landmarks > 32768) throw new MediaPipeError("capacity");
    spend(64);
    return { ...o };
  };
  const category = (v) => {
    const o = record(v, ["score", "index", "categoryName", "displayName"]);
    mpNumber(o.score);
    mpInt(o.index, -2147483648, 2147483647);
    mpText(o.categoryName, 8192);
    mpText(o.displayName, 8192);
    if (++categories > 4096) throw new MediaPipeError("capacity");
    spend(
      64 + o.categoryName.length * 2 + o.displayName.length * 2
    );
    return { ...o };
  };
  const mask = (v) => {
    const m = v;
    const o = native ? m : mpObject(v, [
      "width",
      "height",
      "interpolateValues",
      "storage",
      "data"
    ]);
    const width = mpInt(o.width, 1, 8192), height = mpInt(o.height, 1, 8192);
    if (width * height > 16777216) throw new MediaPipeError("capacity");
    spend(width * height * 4 + 128);
    if (typeof o.interpolateValues !== "boolean" && !(native ? o.interpolateValues === void 0 : o.interpolateValues === null))
      throw new MediaPipeError("format");
    const data = mpView(
      native ? m.getAsFloat32Array() : o.data,
      Float32Array
    );
    if (!(data instanceof Float32Array) || Object.getPrototypeOf(data) !== Float32Array.prototype || !(data.buffer instanceof ArrayBuffer) || data.length !== width * height)
      throw new MediaPipeError("format");
    if (!native && (o.storage !== "float32" || data.byteOffset !== 0 || data.byteLength !== data.buffer.byteLength))
      throw new MediaPipeError("format");
    return {
      width,
      height,
      interpolateValues: typeof o.interpolateValues === "boolean" ? o.interpolateValues : null,
      storage: "float32",
      data: native ? new Float32Array(data) : data
    };
  };
  const raw = record(input, schemas[profile.task]), out = {};
  for (const key of schemas[profile.task]) {
    if (!(key in raw)) {
      if (key === "segmentationMasks" || key === "handednesses") continue;
      throw new MediaPipeError("format");
    }
    const a = mpArray(raw[key], 16);
    if (key === "segmentationMasks" || key === "poseSegmentationMasks")
      out[key] = a.map(mask);
    else if (key === "facialTransformationMatrixes")
      out[key] = a.map((v) => {
        const o = record(v, ["rows", "columns", "data"]), rows = mpInt(o.rows, 1, 16), columns = mpInt(o.columns, 1, 16), data = mpArray(o.data, 256).map(mpNumber);
        if (data.length !== rows * columns) throw new MediaPipeError("format");
        spend(data.length * 8 + 64);
        return { rows, columns, data };
      });
    else if (key === "faceBlendshapes")
      out[key] = a.map((v) => {
        const o = record(v, ["categories", "headIndex", "headName"]);
        mpInt(o.headIndex, -2147483648, 2147483647);
        const headName = mpText(o.headName, 8192);
        spend(headName.length * 2 + 64);
        return {
          categories: mpArray(o.categories, 4096).map(category),
          headIndex: o.headIndex,
          headName
        };
      });
    else if (["handedness", "handednesses", "gestures"].includes(key))
      out[key] = a.map((v) => mpArray(v, 4096).map(category));
    else out[key] = a.map((v) => mpArray(v, 2048).map(point));
  }
  return out;
}
function validateMediaPipeReading(profile, source, value) {
  const o = mpObject(value, [
    "source",
    "task",
    "kind",
    "sequence",
    "input",
    "result"
  ]), owner = mpObject(o.source, [
    "targetUserId",
    "connectionId",
    "deviceId",
    "transport"
  ]);
  if (Object.keys(owner).length !== 4 || Object.keys(owner).some(
    (k) => owner[k] !== source[k]
  ) || o.task !== profile.task || o.kind !== "model-inference")
    throw new MediaPipeError("ownership");
  const input = mpObject(o.input, [
    "timestampMs",
    "clockId",
    "width",
    "height",
    "rotationDegrees"
  ]);
  if (typeof input.timestampMs !== "number" || !Number.isFinite(input.timestampMs) || input.timestampMs < 0 || input.clockId !== profile.clockId)
    throw new MediaPipeError("format");
  mpInt(o.sequence, 0, Number.MAX_SAFE_INTEGER);
  mpInt(input.width, 1, 8192);
  mpInt(input.height, 1, 8192);
  if (input.width * input.height > profile.limits.maxInputPixels)
    throw new MediaPipeError("capacity");
  if (typeof input.rotationDegrees !== "number" || !Number.isSafeInteger(input.rotationDegrees) || input.rotationDegrees % 90)
    throw new MediaPipeError("format");
  return {
    ...o,
    source: mpSource(source),
    input: { ...input },
    result: snapshotMediaPipeResult(profile, o.result)
  };
}

// src/integrations/mediapipe/client.ts
var workers = /* @__PURE__ */ new WeakSet();
var mediaPipeErrorCodes = /* @__PURE__ */ new Set([
  "input",
  "format",
  "capacity",
  "unsupported",
  "backend",
  "busy",
  "closed",
  "aborted",
  "deadline",
  "ownership"
]);
function createMediaPipe(options, reader) {
  const profile = mediaPipeConfig(options), source = mpSource(options.source);
  if (reader !== void 0 && (!reader || typeof reader.next !== "function" || typeof reader.close !== "function"))
    throw new MediaPipeError("input");
  if (options.signal?.aborted) throw new MediaPipeError("aborted");
  let worker;
  try {
    const url = options.workerUrl ?? new URL("../workers/mediapipe-browser.js", import.meta.url);
    worker = options.workerFactory ? options.workerFactory(url) : new Worker(url, { type: "module", name: "health-codec-mediapipe" });
  } catch {
    throw new MediaPipeError("unsupported");
  }
  if (workers.has(worker)) throw new MediaPipeError("ownership");
  workers.add(worker);
  const life = new AbortController();
  let closed = false, lastFailure, id = 0, lastTimestamp = -1, submitted = 0, completed = 0, closing;
  let pending;
  let closeAck, closeId = -1;
  const failure = (code) => new MediaPipeError(
    mediaPipeErrorCodes.has(code) ? code : "backend"
  );
  const request = (method, args, transfer = []) => new Promise((resolve, reject) => {
    if (closed) {
      reject(new MediaPipeError("closed"));
      return;
    }
    if (pending) {
      reject(new MediaPipeError("busy"));
      return;
    }
    const number = ++id, timer = setTimeout(
      () => fail(new MediaPipeError("deadline")),
      profile.limits.timeoutMs
    );
    pending = { id: number, resolve, reject, timer };
    try {
      worker.postMessage({ id: number, method, args }, transfer);
    } catch {
      fail(new MediaPipeError("backend"));
    }
  });
  const receive = (e) => {
    try {
      const data = mpObject(e.data, ["id", "value", "error"]);
      if (closed) {
        if (data.id === closeId) closeAck?.(data);
        return;
      }
      if (!pending || data.id !== pending.id)
        throw new MediaPipeError("format");
      if (data.error !== null) {
        const error2 = mpObject(data.error, ["code"]);
        throw failure(String(error2.code));
      }
      const p = pending;
      pending = void 0;
      clearTimeout(p.timer);
      p.resolve(data.value);
    } catch (e2) {
      fail(e2 instanceof MediaPipeError ? e2 : new MediaPipeError("format"));
    }
  };
  const error = () => fail(new MediaPipeError("backend"));
  function fail(error2) {
    if (closed) return;
    lastFailure = error2;
    void close();
  }
  const abort = () => fail(new MediaPipeError("aborted"));
  function close() {
    return closing ??= (async () => {
      closed = true;
      life.abort();
      options.signal?.removeEventListener("abort", abort);
      if (pending) {
        clearTimeout(pending.timer);
        pending.reject(lastFailure ?? new MediaPipeError("closed"));
        pending = void 0;
      }
      const ack = new Promise((resolve) => {
        closeAck = resolve;
      });
      closeId = ++id;
      try {
        worker.postMessage({ id: closeId, method: "close", args: {} });
      } catch {
        closeAck?.(null);
      }
      let timer;
      const value = await Promise.race([
        ack,
        new Promise((resolve) => {
          timer = setTimeout(
            () => resolve(null),
            profile.limits.closeTimeoutMs
          );
        })
      ]);
      clearTimeout(timer);
      closeAck = void 0;
      let taskClosed = false, workerTerminated = false, frameSourceClosed = reader ? false : null;
      try {
        const a = mpObject(value, ["id", "value", "error"]);
        const v = mpObject(a.value, ["taskClosed"]);
        taskClosed = a.error === null && v.taskClosed === true;
      } catch {
      }
      worker.removeEventListener("message", receive);
      worker.removeEventListener("error", error);
      worker.removeEventListener("messageerror", error);
      try {
        worker.terminate();
        workerTerminated = true;
        workers.delete(worker);
      } catch {
      }
      if (reader) {
        let timer2;
        try {
          frameSourceClosed = await Promise.race([
            Promise.resolve().then(() => reader.close()).then(() => true),
            new Promise((resolve) => {
              timer2 = setTimeout(
                () => resolve(false),
                profile.limits.closeTimeoutMs
              );
            })
          ]);
        } catch {
          frameSourceClosed = false;
        } finally {
          clearTimeout(timer2);
        }
      }
      return Object.freeze({
        forced: !taskClosed || !workerTerminated || frameSourceClosed === false,
        taskClosed,
        workerTerminated,
        frameSourceClosed,
        ...lastFailure ? { failure: { code: lastFailure.code } } : {}
      });
    })();
  }
  worker.addEventListener("message", receive);
  worker.addEventListener("error", error);
  worker.addEventListener("messageerror", error);
  options.signal?.addEventListener("abort", abort, { once: true });
  const ready = request("init", { profile, source }).then((v) => {
    const o = mpObject(v, ["task", "initialized"]);
    if (o.task !== profile.task || o.initialized !== true)
      throw new MediaPipeError("ownership");
  }).catch((e) => {
    const f = e instanceof MediaPipeError ? e : new MediaPipeError("backend");
    fail(f);
    throw f;
  });
  void ready.catch(() => {
  });
  async function inferFrame(frame, fromReader = false) {
    if (closed) throw new MediaPipeError("closed");
    if (pending || reading && !fromReader) throw new MediaPipeError("busy");
    const f = mpObject(frame, ["image", "timestampMs", "rotationDegrees"]);
    const time = f.timestampMs, rotation = f.rotationDegrees ?? 0;
    if (typeof time !== "number" || !Number.isFinite(time) || time < 0 || !Number.isSafeInteger(rotation) || rotation % 90 || profile.runningMode === "VIDEO" && time <= lastTimestamp)
      throw new MediaPipeError("input");
    let width, height, image = f.image, transfer;
    if (typeof ImageBitmap === "function" && image instanceof ImageBitmap || typeof VideoFrame === "function" && image instanceof VideoFrame) {
      if (["width", "height", "displayWidth", "displayHeight"].some(
        (k) => Object.getOwnPropertyDescriptor(image, k)
      ))
        throw new MediaPipeError("input");
      const v = image;
      width = "displayWidth" in image ? v.displayWidth : v.width;
      height = "displayHeight" in image ? v.displayHeight : v.height;
      transfer = [image];
    } else {
      const v = mpObject(image, ["width", "height", "data"]);
      width = mpInt(v.width, 1, 8192);
      height = mpInt(v.height, 1, 8192);
      const a = mpView(v.data, Uint8ClampedArray);
      if (!(a instanceof Uint8ClampedArray) || Object.getPrototypeOf(a) !== Uint8ClampedArray.prototype || !(a.buffer instanceof ArrayBuffer) || a.byteOffset !== 0 || a.byteLength !== a.buffer.byteLength || a.length !== width * height * 4)
        throw new MediaPipeError("input");
      image = { width, height, data: a };
      transfer = [a.buffer];
    }
    mpInt(width, 1, 8192);
    mpInt(height, 1, 8192);
    if (width * height > profile.limits.maxInputPixels)
      throw new MediaPipeError("capacity");
    await ready;
    if (closed) throw new MediaPipeError("closed");
    if (pending || reading && !fromReader) throw new MediaPipeError("busy");
    const input = {
      timestampMs: time,
      clockId: profile.clockId,
      width,
      height,
      rotationDegrees: rotation
    };
    lastTimestamp = time;
    submitted++;
    try {
      const v = await request("infer", { image, input }, transfer);
      const reading2 = validateMediaPipeReading(profile, source, v);
      if (reading2.sequence !== completed || Object.keys(input).some(
        (k) => reading2.input[k] !== input[k]
      ))
        throw new MediaPipeError("ownership");
      completed++;
      return reading2;
    } catch (e) {
      const f2 = e instanceof MediaPipeError ? e : new MediaPipeError("backend");
      if (f2.code !== "busy") fail(f2);
      throw f2;
    }
  }
  let reading = false;
  const result = {
    source,
    ready,
    get closed() {
      return closed;
    },
    get lastFailure() {
      return lastFailure;
    },
    infer: (frame) => inferFrame(frame),
    async read() {
      if (closed) throw new MediaPipeError("closed");
      if (!reader) throw new MediaPipeError("unsupported");
      if (reading || pending) throw new MediaPipeError("busy");
      reading = true;
      let timer;
      let abortRead;
      try {
        await ready;
        const frame = await Promise.race([
          reader.next(life.signal).then((frame2) => {
            if (closed && frame2) {
              if (typeof ImageBitmap === "function" && frame2.image instanceof ImageBitmap || typeof VideoFrame === "function" && frame2.image instanceof VideoFrame)
                frame2.image.close();
              throw new MediaPipeError("closed");
            }
            return frame2;
          }),
          new Promise((_, reject) => {
            abortRead = () => reject(lastFailure ?? new MediaPipeError("closed"));
            life.signal.addEventListener("abort", abortRead, { once: true });
            if (life.signal.aborted) abortRead();
          }),
          new Promise((_, reject) => {
            timer = setTimeout(
              () => reject(new MediaPipeError("deadline")),
              profile.limits.timeoutMs
            );
          })
        ]);
        if (frame === null) return null;
        if (closed) {
          if ("close" in frame.image) frame.image.close();
          throw new MediaPipeError("closed");
        }
        return await inferFrame(frame, true);
      } catch (e) {
        const f = e instanceof MediaPipeError ? e : new MediaPipeError("backend");
        if (f.code !== "busy") fail(f);
        throw f;
      } finally {
        clearTimeout(timer);
        if (abortRead) life.signal.removeEventListener("abort", abortRead);
        reading = false;
      }
    },
    metadata() {
      if (closed) throw new MediaPipeError("closed");
      return structuredClone(profile);
    },
    stats: () => Object.freeze({ submitted, completed, pending: !!pending || reading }),
    close() {
      life.abort();
      return close();
    }
  };
  if (options.signal?.aborted) abort();
  return Object.freeze(result);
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

// src/integrations/mediapipe/device.ts
function mediaPipeDevice(input) {
  const raw = mpObject(input), frames = raw.frames;
  delete raw.frames;
  if (typeof frames !== "function" || "signal" in raw)
    throw new MediaPipeError("input");
  const config = mediaPipeConfig(raw), source = mpSource(input.source);
  const options = {
    ...raw,
    source,
    runtime: config.runtime,
    options: config.options
  };
  const read = (c) => c.read();
  const routes = {
    profile: {
      readerKey: "profile",
      read: async (c) => ({ profile: c.metadata() }),
      select: (r) => "profile" in r ? r.profile : void 0
    },
    activity: { read, select: (r) => "profile" in r ? void 0 : r }
  };
  if (config.options.outputSegmentationMasks === true || config.options.outputPoseSegmentationMasks === true)
    routes.imaging = {
      read,
      select: (r) => {
        if ("profile" in r) return;
        const result = r.result;
        return {
          task: r.task,
          input: r.input,
          masks: result.segmentationMasks ?? result.poseSegmentationMasks ?? []
        };
      }
    };
  return pullDevice({
    id: "mediapipe:" + source.deviceId,
    transport: "browser",
    routes,
    connect: async (setup, signal) => {
      if (setup !== void 0 && Reflect.ownKeys(mpObject(setup)).length)
        throw new MediaPipeError("input");
      const reader = await frames(signal);
      try {
        return createMediaPipe({ ...options, signal }, reader);
      } catch (e) {
        if (typeof reader?.close === "function") {
          let timer;
          try {
            await Promise.race([
              Promise.resolve().then(() => reader.close()),
              new Promise((resolve) => {
                timer = setTimeout(resolve, config.limits.closeTimeoutMs);
              })
            ]);
          } catch {
          } finally {
            clearTimeout(timer);
          }
        }
        throw e;
      }
    }
  });
}

// src/integrations/mediapipe/camera.ts
async function abortable(promise, signal) {
  let abort;
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => {
        abort = () => reject(new MediaPipeError("aborted"));
        signal.addEventListener("abort", abort, { once: true });
        if (signal.aborted) abort();
      })
    ]);
  } finally {
    if (abort) signal.removeEventListener("abort", abort);
  }
}
function constraintsSnapshot(v, depth = 0) {
  if (depth > 8) throw new MediaPipeError("capacity");
  if (typeof v === "string" || typeof v === "boolean" || typeof v === "number" && Number.isFinite(v))
    return v;
  if (Array.isArray(v))
    return mpArray(v, 256).map((x) => constraintsSnapshot(x, depth + 1));
  const o = mpObject(v);
  if (Object.keys(o).length > 128) throw new MediaPipeError("capacity");
  return Object.fromEntries(
    Object.entries(o).map(([k, x]) => [k, constraintsSnapshot(x, depth + 1)])
  );
}
function mediaPipeVideo(video) {
  return async (signal) => {
    if (typeof video?.requestVideoFrameCallback !== "function" || typeof createImageBitmap !== "function")
      throw new MediaPipeError("unsupported");
    let closed = false, pending = false, cancel;
    return {
      async next(readSignal) {
        if (closed) throw new MediaPipeError("closed");
        if (pending) throw new MediaPipeError("busy");
        pending = true;
        try {
          return await new Promise((resolve, reject) => {
            let token;
            const abort = () => {
              if (token !== void 0) video.cancelVideoFrameCallback(token);
              cleanup();
              reject(new MediaPipeError("aborted"));
            };
            const cleanup = () => {
              signal.removeEventListener("abort", abort);
              readSignal.removeEventListener("abort", abort);
              cancel = void 0;
            };
            cancel = abort;
            token = video.requestVideoFrameCallback((_now, metadata) => {
              cleanup();
              void createImageBitmap(video).then(
                (image) => {
                  if (closed || signal.aborted || readSignal.aborted) {
                    image.close();
                    reject(new MediaPipeError("aborted"));
                  } else
                    resolve({ image, timestampMs: metadata.mediaTime * 1e3 });
                },
                () => reject(new MediaPipeError("backend"))
              );
            });
            signal.addEventListener("abort", abort, { once: true });
            readSignal.addEventListener("abort", abort, { once: true });
            if (signal.aborted || readSignal.aborted) abort();
          });
        } finally {
          pending = false;
        }
      },
      close() {
        closed = true;
        cancel?.();
      }
    };
  };
}
function mediaPipeCamera(constraints = true) {
  constraints = constraintsSnapshot(constraints);
  return async (signal) => {
    if (typeof navigator === "undefined" || typeof navigator.mediaDevices?.getUserMedia !== "function" || typeof document !== "object")
      throw new MediaPipeError("unsupported");
    if (signal.aborted) throw new MediaPipeError("aborted");
    let stream, video, reader, closed = false;
    const stop = () => {
      if (closed) return;
      closed = true;
      reader?.close();
      if (video) {
        video.pause();
        video.srcObject = null;
      }
      for (const track of stream?.getTracks() ?? []) track.stop();
    };
    const permission = navigator.mediaDevices.getUserMedia({ video: constraints, audio: false }).then((value) => {
      if (closed || signal.aborted) {
        for (const t of value.getTracks()) t.stop();
        throw new MediaPipeError("aborted");
      }
      stream = value;
      return value;
    });
    const abort = () => stop();
    signal.addEventListener("abort", abort, { once: true });
    try {
      const media = await abortable(permission, signal);
      video = document.createElement("video");
      video.muted = true;
      video.playsInline = true;
      video.srcObject = media;
      await abortable(video.play(), signal);
      if (closed || signal.aborted) throw new MediaPipeError("aborted");
      reader = await mediaPipeVideo(video)(signal);
      return {
        next: (s) => reader.next(s),
        close() {
          signal.removeEventListener("abort", abort);
          stop();
        }
      };
    } catch (e) {
      signal.removeEventListener("abort", abort);
      stop();
      throw e instanceof MediaPipeError ? e : new MediaPipeError("backend");
    }
  };
}
export {
  MediaPipeError,
  createMediaPipe,
  mediaPipeCamera,
  mediaPipeConfig,
  mediaPipeDevice,
  mediaPipeVideo,
  snapshotMediaPipeResult,
  validateMediaPipeReading
};
