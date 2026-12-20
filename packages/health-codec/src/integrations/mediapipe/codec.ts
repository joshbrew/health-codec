import {
  MediaPipeError,
  type MediaPipeTask,
  type MediaPipeOptions,
  type MediaPipeResults,
  type MediaPipeReading,
  type MediaPipeProfile,
  type MediaPipeMask,
} from "./types.js";
export function mpView(
  v: unknown,
  type: typeof Float32Array,
): Float32Array<ArrayBuffer>;
export function mpView(
  v: unknown,
  type: typeof Uint8ClampedArray,
): Uint8ClampedArray<ArrayBuffer>;
export function mpView(
  v: unknown,
  type: typeof Float32Array | typeof Uint8ClampedArray,
) {
  if (
    !(v instanceof type) ||
    Object.getPrototypeOf(v) !== type.prototype ||
    ["buffer", "byteLength", "byteOffset", "length"].some((k) =>
      Object.getOwnPropertyDescriptor(v, k),
    )
  )
    throw new MediaPipeError("format");
  if (
    !(v.buffer instanceof ArrayBuffer) ||
    Object.getOwnPropertyDescriptor(v.buffer, "byteLength")
  )
    throw new MediaPipeError("format");
  return v;
}
export function mpObject(
  v: unknown,
  allowed?: readonly string[],
): Record<string, unknown> {
  if (
    !v ||
    typeof v !== "object" ||
    Array.isArray(v) ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(v))
  )
    throw new MediaPipeError("format");
  const out: Record<string, unknown> = Object.create(null);
  for (const key of Reflect.ownKeys(v)) {
    const d = Object.getOwnPropertyDescriptor(v, key)!;
    if (
      typeof key !== "string" ||
      !d.enumerable ||
      !("value" in d) ||
      d.value === undefined ||
      (allowed && !allowed.includes(key))
    )
      throw new MediaPipeError("format");
    out[key] = d.value;
  }
  return out;
}
export function mpArray(v: unknown, max: number): unknown[] {
  if (
    !Array.isArray(v) ||
    v.length > max ||
    Reflect.ownKeys(v).length !== v.length + 1
  )
    throw new MediaPipeError("capacity");
  return Array.from({ length: v.length }, (_, i) => {
    const d = Object.getOwnPropertyDescriptor(v, String(i));
    if (!d?.enumerable || !("value" in d)) throw new MediaPipeError("format");
    return d.value;
  });
}
export function mpInt(v: unknown, min: number, max: number): number {
  if (typeof v !== "number" || !Number.isSafeInteger(v) || v < min || v > max)
    throw new MediaPipeError("input");
  return v;
}
export function mpNumber(v: unknown): number {
  if (typeof v !== "number") throw new MediaPipeError("format");
  return v;
}
export function mpText(v: unknown, max = 4096): string {
  if (typeof v !== "string" || v.length > max)
    throw new MediaPipeError("format");
  return v;
}
const taskKeys = {
  pose: [
    "numPoses",
    "minPoseDetectionConfidence",
    "minPosePresenceConfidence",
    "minTrackingConfidence",
    "outputSegmentationMasks",
  ],
  hand: [
    "numHands",
    "minHandDetectionConfidence",
    "minHandPresenceConfidence",
    "minTrackingConfidence",
  ],
  face: [
    "numFaces",
    "minFaceDetectionConfidence",
    "minFacePresenceConfidence",
    "minTrackingConfidence",
    "outputFaceBlendshapes",
    "outputFacialTransformationMatrixes",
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
    "minHandLandmarksConfidence",
  ],
  gesture: [
    "numHands",
    "minHandDetectionConfidence",
    "minHandPresenceConfidence",
    "minTrackingConfidence",
    "cannedGesturesClassifierOptions",
    "customGesturesClassifierOptions",
  ],
} as const;
const uri = (value: unknown) => {
  const u = new URL(
    mpText(value),
    typeof location === "object" ? location.href : import.meta.url,
  );
  if (!["http:", "https:"].includes(u.protocol) || u.username || u.password)
    throw new MediaPipeError("input");
  return u.href;
};
function classifier(v: unknown) {
  const o = mpObject(v, [
    "displayNamesLocale",
    "maxResults",
    "scoreThreshold",
    "categoryAllowlist",
    "categoryDenylist",
  ]);
  for (const [k, v] of Object.entries(o)) {
    if (k === "displayNamesLocale") mpText(v, 64);
    else if (k === "maxResults") {
      if (v !== -1) mpInt(v, 1, 4096);
    } else if (k === "scoreThreshold") {
      if (typeof v !== "number" || !Number.isFinite(v) || v < 0 || v > 1)
        throw new MediaPipeError("input");
    } else o[k] = mpArray(v, 256).map((v) => mpText(v, 1024));
  }
  if (
    (o.categoryAllowlist as unknown[] | undefined)?.length &&
    (o.categoryDenylist as unknown[] | undefined)?.length
  )
    throw new MediaPipeError("input");
  return Object.freeze(o);
}
export function mediaPipeConfig<T extends MediaPipeTask>(
  input: MediaPipeOptions<T>,
): MediaPipeProfile<T> {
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
      "signal",
    ]);
    if (!Object.hasOwn(taskKeys, String(o.task)))
      throw new MediaPipeError("input");
    const task = o.task as T;
    const r = mpObject(o.runtime, [
      "moduleUrl",
      "wasmRoot",
      "modelAssetPath",
      "delegate",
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
      else if (
        typeof value !== "number" ||
        !Number.isFinite(value) ||
        value < 0 ||
        value > 1
      )
        throw new MediaPipeError("input");
    }
    const mode = o.runningMode ?? "VIDEO",
      clock = mpText(o.clockId ?? "input-ms", 256);
    if (!clock || !["VIDEO", "IMAGE"].includes(mode as string))
      throw new MediaPipeError("input");
    const source = mpObject(o.source, [
      "targetUserId",
      "connectionId",
      "deviceId",
      "transport",
    ]);
    if (
      Object.keys(source).length !== 4 ||
      Object.values(source).some((v) => !mpText(v, 2048).trim()) ||
      source.transport !== "browser"
    )
      throw new MediaPipeError("input");
    if (o.workerFactory !== undefined && typeof o.workerFactory !== "function")
      throw new MediaPipeError("input");
    if (
      o.workerUrl !== undefined &&
      typeof o.workerUrl !== "string" &&
      !(o.workerUrl instanceof URL)
    )
      throw new MediaPipeError("input");
    if (o.signal !== undefined && !(o.signal instanceof AbortSignal))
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
        delegate,
      }),
      runningMode: mode,
      clockId: clock,
      options: Object.freeze(options),
      limits: Object.freeze({
        maxInputPixels: mpInt(o.maxInputPixels ?? 2073600, 1, 16777216),
        maxResultBytes: mpInt(o.maxResultBytes ?? 16777216, 1024, 67108864),
        timeoutMs: mpInt(o.timeoutMs ?? 30000, 1, 120000),
        closeTimeoutMs: mpInt(o.closeTimeoutMs ?? 1000, 1, 5000),
      }),
    }) as MediaPipeProfile<T>;
  } catch {
    throw new MediaPipeError("input");
  }
}
export function mpSource(input: MediaPipeOptions["source"]) {
  const o = mpObject(input, [
    "targetUserId",
    "connectionId",
    "deviceId",
    "transport",
  ]);
  return Object.freeze({ ...o }) as unknown as MediaPipeOptions["source"];
}
const schemas = {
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
    "rightHandWorldLandmarks",
  ],
  gesture: [
    "landmarks",
    "worldLandmarks",
    "handedness",
    "handednesses",
    "gestures",
  ],
} as const;
/** Copies native scalars/arrays and callback-owned masks once. Client validation reuses owned masks and never rescales/reorders values. */
export function snapshotMediaPipeResult<T extends MediaPipeTask>(
  profile: MediaPipeProfile<T>,
  input: unknown,
  native = false,
): MediaPipeResults[T] {
  let bytes = 1024,
    landmarks = 0,
    categories = 0;
  const spend = (n: number) => {
    bytes += n;
    if (bytes > profile.limits.maxResultBytes)
      throw new MediaPipeError("capacity");
  };
  const record = (v: unknown, allowed: readonly string[]) => {
    // Native result containers can be SDK classes;only declared own data fields are read.
    if (!native) return mpObject(v, allowed);
    if (!v || typeof v !== "object") throw new MediaPipeError("format");
    const o: Record<string, unknown> = {};
    for (const key of Reflect.ownKeys(v)) {
      const d = Object.getOwnPropertyDescriptor(v, key)!;
      if (typeof key !== "string" || !allowed.includes(key) || !("value" in d))
        throw new MediaPipeError("format");
      if (d.value !== undefined) o[key] = d.value;
    }
    return o;
  };
  const point = (v: unknown) => {
    const o = record(v, ["x", "y", "z", "visibility", "presence"]);
    for (const k of ["x", "y", "z"]) mpNumber(o[k]);
    for (const k of ["visibility", "presence"]) if (k in o) mpNumber(o[k]);
    if (++landmarks > 32768) throw new MediaPipeError("capacity");
    spend(64);
    return { ...o };
  };
  const category = (v: unknown) => {
    const o = record(v, ["score", "index", "categoryName", "displayName"]);
    mpNumber(o.score);
    mpInt(o.index, -2147483648, 2147483647);
    mpText(o.categoryName, 8192);
    mpText(o.displayName, 8192);
    if (++categories > 4096) throw new MediaPipeError("capacity");
    spend(
      64 +
        (o.categoryName as string).length * 2 +
        (o.displayName as string).length * 2,
    );
    return { ...o };
  };
  const mask = (v: unknown): MediaPipeMask => {
    const m = v as {
      width: number;
      height: number;
      interpolateValues: boolean;
      getAsFloat32Array(): Float32Array;
    };
    const o = native
      ? m
      : mpObject(v, [
          "width",
          "height",
          "interpolateValues",
          "storage",
          "data",
        ]);
    const width = mpInt(o.width, 1, 8192),
      height = mpInt(o.height, 1, 8192);
    if (width * height > 16777216) throw new MediaPipeError("capacity");
    spend(width * height * 4 + 128);
    if (
      typeof o.interpolateValues !== "boolean" &&
      !(native
        ? o.interpolateValues === undefined
        : o.interpolateValues === null)
    )
      throw new MediaPipeError("format");
    const data = mpView(
      native ? m.getAsFloat32Array() : (o as Record<string, unknown>).data,
      Float32Array,
    );
    if (
      !(data instanceof Float32Array) ||
      Object.getPrototypeOf(data) !== Float32Array.prototype ||
      !(data.buffer instanceof ArrayBuffer) ||
      data.length !== width * height
    )
      throw new MediaPipeError("format");
    if (
      !native &&
      ((o as Record<string, unknown>).storage !== "float32" ||
        data.byteOffset !== 0 ||
        data.byteLength !== data.buffer.byteLength)
    )
      throw new MediaPipeError("format");
    return {
      width,
      height,
      interpolateValues:
        typeof o.interpolateValues === "boolean" ? o.interpolateValues : null,
      storage: "float32",
      data: native ? new Float32Array(data) : data,
    };
  };
  const raw = record(input, schemas[profile.task]),
    out: Record<string, unknown> = {};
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
        const o = record(v, ["rows", "columns", "data"]),
          rows = mpInt(o.rows, 1, 16),
          columns = mpInt(o.columns, 1, 16),
          data = mpArray(o.data, 256).map(mpNumber);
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
          headName,
        };
      });
    else if (["handedness", "handednesses", "gestures"].includes(key))
      out[key] = a.map((v) => mpArray(v, 4096).map(category));
    else out[key] = a.map((v) => mpArray(v, 2048).map(point));
  }
  return out as unknown as MediaPipeResults[T];
}
export function validateMediaPipeReading<T extends MediaPipeTask>(
  profile: MediaPipeProfile<T>,
  source: MediaPipeOptions["source"],
  value: unknown,
): MediaPipeReading<T> {
  const o = mpObject(value, [
      "source",
      "task",
      "kind",
      "sequence",
      "input",
      "result",
    ]),
    owner = mpObject(o.source, [
      "targetUserId",
      "connectionId",
      "deviceId",
      "transport",
    ]);
  if (
    Object.keys(owner).length !== 4 ||
    Object.keys(owner).some(
      (k) => owner[k] !== source[k as keyof typeof source],
    ) ||
    o.task !== profile.task ||
    o.kind !== "model-inference"
  )
    throw new MediaPipeError("ownership");
  const input = mpObject(o.input, [
    "timestampMs",
    "clockId",
    "width",
    "height",
    "rotationDegrees",
  ]);
  if (
    typeof input.timestampMs !== "number" ||
    !Number.isFinite(input.timestampMs) ||
    input.timestampMs < 0 ||
    input.clockId !== profile.clockId
  )
    throw new MediaPipeError("format");
  mpInt(o.sequence, 0, Number.MAX_SAFE_INTEGER);
  mpInt(input.width, 1, 8192);
  mpInt(input.height, 1, 8192);
  if (
    (input.width as number) * (input.height as number) >
    profile.limits.maxInputPixels
  )
    throw new MediaPipeError("capacity");
  if (
    typeof input.rotationDegrees !== "number" ||
    !Number.isSafeInteger(input.rotationDegrees) ||
    input.rotationDegrees % 90
  )
    throw new MediaPipeError("format");
  return {
    ...o,
    source: mpSource(source),
    input: { ...input },
    result: snapshotMediaPipeResult(profile, o.result),
  } as unknown as MediaPipeReading<T>;
}
