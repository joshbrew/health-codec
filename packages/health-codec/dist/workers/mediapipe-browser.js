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

// src/integrations/mediapipe/worker.ts
var classes = {
  pose: "PoseLandmarker",
  hand: "HandLandmarker",
  face: "FaceLandmarker",
  holistic: "HolisticLandmarker",
  gesture: "GestureRecognizer"
};
function startMediaPipeWorker(port) {
  let profile, source, task, opening, closing = false, busy = false, sequence = 0, lastTime = -1;
  const reply = (id, value, error = null, transfer = []) => port.postMessage(
    { id, value, error: error ? { code: error } : null },
    transfer
  );
  const stop = () => {
    if (task) {
      task.close();
      task = void 0;
    }
  };
  async function init(args) {
    const a = mpObject(args, ["profile", "source"]), p = mpObject(a.profile, [
      "kind",
      "task",
      "sdkContract",
      "observedSdkVersion",
      "runtime",
      "runningMode",
      "clockId",
      "options",
      "limits"
    ]);
    profile = mediaPipeConfig({
      source: a.source,
      task: p.task,
      runtime: p.runtime,
      options: p.options,
      runningMode: p.runningMode,
      clockId: p.clockId,
      ...mpObject(p.limits, [
        "maxInputPixels",
        "maxResultBytes",
        "timeoutMs",
        "closeTimeoutMs"
      ])
    });
    source = a.source;
    if (p.kind !== "model-inference" || p.sdkContract !== profile.sdkContract || p.observedSdkVersion !== null)
      throw new MediaPipeError("input");
    if (typeof OffscreenCanvas !== "function")
      throw new MediaPipeError("unsupported");
    const sdk = await import(
      /* @vite-ignore */
      profile.runtime.moduleUrl
    );
    if (closing) return;
    if (!await sdk.FilesetResolver.isSimdSupported())
      throw new MediaPipeError("unsupported");
    const files = await sdk.FilesetResolver.forVisionTasks(
      profile.runtime.wasmRoot,
      true
    );
    if (closing) return;
    const ctor = sdk[classes[profile.task]];
    if (typeof ctor?.createFromOptions !== "function")
      throw new MediaPipeError("unsupported");
    task = await ctor.createFromOptions(files, {
      ...profile.options,
      runningMode: profile.runningMode,
      baseOptions: {
        modelAssetPath: profile.runtime.modelAssetPath,
        delegate: profile.runtime.delegate
      },
      canvas: new OffscreenCanvas(1, 1)
    });
    if (closing) {
      stop();
      return;
    }
  }
  port.onMessage((value) => {
    let id = -1, method = "";
    try {
      const m = mpObject(value, ["id", "method", "args"]);
      id = mpInt(m.id, 1, Number.MAX_SAFE_INTEGER);
      method = String(m.method);
      if (method === "close") {
        closing = true;
        void (async () => {
          try {
            await opening?.catch(() => {
            });
            stop();
            reply(id, { taskClosed: true });
          } catch {
            reply(id, { taskClosed: false }, "backend");
          }
        })();
        return;
      }
      if (closing) throw new MediaPipeError("closed");
      if (method === "init") {
        if (opening || profile) throw new MediaPipeError("busy");
        opening = init(m.args);
        void opening.then(() => {
          if (!closing) reply(id, { task: profile.task, initialized: true });
        }).catch((e) => {
          if (!closing)
            reply(id, null, e instanceof MediaPipeError ? e.code : "backend");
        });
        return;
      }
      if (method !== "infer" || !profile || !task)
        throw new MediaPipeError("unsupported");
      if (busy) throw new MediaPipeError("busy");
      busy = true;
      const args = mpObject(m.args, ["image", "input"]), input = mpObject(args.input, [
        "timestampMs",
        "clockId",
        "width",
        "height",
        "rotationDegrees"
      ]);
      let image = args.image;
      try {
        if (typeof input.timestampMs !== "number" || !Number.isFinite(input.timestampMs) || input.timestampMs < 0 || input.clockId !== profile.clockId || profile.runningMode === "VIDEO" && input.timestampMs <= lastTime)
          throw new MediaPipeError("input");
        const width = mpInt(input.width, 1, 8192), height = mpInt(input.height, 1, 8192);
        if (width * height > profile.limits.maxInputPixels)
          throw new MediaPipeError("capacity");
        if (typeof input.rotationDegrees !== "number" || !Number.isSafeInteger(input.rotationDegrees) || input.rotationDegrees % 90)
          throw new MediaPipeError("input");
        if (typeof ImageBitmap === "function" && image instanceof ImageBitmap || typeof VideoFrame === "function" && image instanceof VideoFrame) {
          const f = image;
          if (("displayWidth" in f ? f.displayWidth : f.width) !== width || ("displayHeight" in f ? f.displayHeight : f.height) !== height)
            throw new MediaPipeError("ownership");
        } else {
          const rgba = mpObject(image, ["width", "height", "data"]);
          mpView(rgba.data, Uint8ClampedArray);
          if (rgba.width !== width || rgba.height !== height || !(rgba.data instanceof Uint8ClampedArray) || rgba.data.length !== width * height * 4 || !(rgba.data.buffer instanceof ArrayBuffer) || rgba.data.byteOffset !== 0 || rgba.data.byteLength !== rgba.data.buffer.byteLength)
            throw new MediaPipeError("format");
          image = new ImageData(
            rgba.data,
            width,
            height
          );
        }
        lastTime = input.timestampMs;
        const imageOptions = { rotationDegrees: input.rotationDegrees };
        let result;
        if (profile.task === "pose" || profile.task === "holistic") {
          let count = 0;
          const callback = (value2) => {
            if (++count !== 1) throw new MediaPipeError("format");
            result = snapshotMediaPipeResult(profile, value2, true);
          };
          if (profile.runningMode === "VIDEO")
            task.detectForVideo(
              image,
              input.timestampMs,
              imageOptions,
              callback
            );
          else task.detect(image, imageOptions, callback);
          if (count !== 1) throw new MediaPipeError("backend");
        } else {
          const method2 = profile.task === "gesture" ? profile.runningMode === "VIDEO" ? "recognizeForVideo" : "recognize" : profile.runningMode === "VIDEO" ? "detectForVideo" : "detect";
          const native = profile.runningMode === "VIDEO" ? task[method2](image, input.timestampMs, imageOptions) : task[method2](image, imageOptions);
          result = snapshotMediaPipeResult(profile, native, true);
        }
        const transfer = [];
        const r = result;
        for (const key of ["segmentationMasks", "poseSegmentationMasks"])
          for (const mask of r[key] ?? [])
            transfer.push(mask.data.buffer);
        reply(
          id,
          {
            source,
            task: profile.task,
            kind: "model-inference",
            sequence: sequence++,
            input,
            result
          },
          null,
          transfer
        );
      } finally {
        if (typeof ImageBitmap === "function" && args.image instanceof ImageBitmap || typeof VideoFrame === "function" && args.image instanceof VideoFrame)
          args.image.close();
        busy = false;
      }
    } catch (e) {
      reply(id, null, e instanceof MediaPipeError ? e.code : "backend");
    }
  });
}

// src/workers/mediapipe-browser.ts
var scope = globalThis;
startMediaPipeWorker({
  postMessage: (value, transfer = []) => scope.postMessage(value, transfer),
  onMessage: (listener) => scope.addEventListener("message", (event) => listener(event.data))
});
