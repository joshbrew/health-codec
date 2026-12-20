import {
  WebGazerError,
  type WebGazerOptions,
  type WebGazerProfile,
  type WebGazerNativeFrame,
  type WebGazerCalibrationSample,
  type WebGazerEyeFeatures,
  type WebGazerCalibrationTarget,
  type WebGazerViewport,
} from "./types.js";

export function wgObject(value: unknown): Record<string, unknown> {
  if (
    !value ||
    typeof value !== "object" ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(value))
  )
    throw new WebGazerError("format");
  const out: Record<string, unknown> = Object.create(null);
  for (const key of Reflect.ownKeys(value)) {
    if (
      typeof key !== "string" ||
      key === "__proto__" ||
      key === "constructor" ||
      key === "prototype"
    )
      throw new WebGazerError("format");
    const d = Object.getOwnPropertyDescriptor(value, key)!;
    if (!d.enumerable || !("value" in d) || d.value === undefined)
      throw new WebGazerError("format");
    out[key] = d.value;
  }
  return out;
}
function exact(value: unknown, required: string[], optional: string[] = []) {
  const v = wgObject(value);
  if (
    required.some((k) => !Object.hasOwn(v, k)) ||
    Object.keys(v).some((k) => !required.includes(k) && !optional.includes(k))
  )
    throw new WebGazerError("format");
  return v;
}
export function wgNumber(v: unknown, min = -Infinity, max = Infinity): number {
  if (typeof v !== "number" || !Number.isFinite(v) || v < min || v > max)
    throw new WebGazerError("format");
  return v;
}
function nativeNumber(v: unknown): number {
  if (typeof v !== "number") throw new WebGazerError("format");
  return v;
}
function integer(v: unknown, min: number, max: number) {
  const n = wgNumber(v, min, max);
  if (!Number.isSafeInteger(n)) throw new WebGazerError("format");
  return n;
}
function text(v: unknown, max = 2048) {
  if (typeof v !== "string" || !v.length || v.length > max || v.includes("\0"))
    throw new WebGazerError("format");
  return v;
}
export function wgUrl(v: unknown, base?: string) {
  try {
    const u = new URL(text(v), base);
    if (!["http:", "https:"].includes(u.protocol) || u.username || u.password)
      throw new WebGazerError("input");
    return u.href;
  } catch {
    throw new WebGazerError("input");
  }
}
export function wgViewport(input: unknown): WebGazerViewport {
  const v = exact(input, ["width", "height", "devicePixelRatio"]);
  return {
    width: integer(v.width, 1, 32768),
    height: integer(v.height, 1, 32768),
    devicePixelRatio: wgNumber(v.devicePixelRatio, 0.01, 100),
  };
}
export function wgTarget(
  input: unknown,
  viewport: WebGazerViewport,
): Required<WebGazerCalibrationTarget> {
  const v = exact(input, ["x", "y"], ["eventType"]);
  if (
    v.eventType !== undefined &&
    v.eventType !== "click" &&
    v.eventType !== "move"
  )
    throw new WebGazerError("input");
  return {
    x: wgNumber(v.x, 0, viewport.width),
    y: wgNumber(v.y, 0, viewport.height),
    eventType: (v.eventType as "click" | "move") ?? "click",
  };
}
function jsonCopy(v: unknown, depth = 0, budget = { nodes: 0 }): unknown {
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
      jsonCopy(x, depth + 1, budget),
    ]),
  );
}
export function webGazerConfig(input: WebGazerOptions): {
  profile: WebGazerProfile;
  source: WebGazerOptions["source"];
  bootstrapUrl?: string;
  frameUrl?: string;
  signal?: AbortSignal;
} {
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
        "signal",
      ],
    ),
    s = exact(v.source, [
      "targetUserId",
      "connectionId",
      "deviceId",
      "transport",
    ]),
    runtime = exact(v.runtime, ["scriptUrl", "solutionPath"]);
  const source = {
    targetUserId: text(s.targetUserId, 256),
    connectionId: text(s.connectionId, 256),
    deviceId: text(s.deviceId, 256),
    transport: text(s.transport, 256),
  };
  if (source.transport !== "browser") throw new WebGazerError("input");
  const regression = v.regression ?? "ridge",
    filter = v.applyKalmanFilter ?? false;
  if (
    !["ridge", "weightedRidge"].includes(regression as string) ||
    typeof filter !== "boolean"
  )
    throw new WebGazerError("input");
  const base = typeof document !== "undefined" ? document.baseURI : undefined;
  const url = (x: unknown) => wgUrl(x instanceof URL ? x.href : x, base);
  if (v.bootstrapUrl !== undefined && v.frameUrl !== undefined)
    throw new WebGazerError("input");
  const video = jsonCopy(
    v.video ?? {
      width: { ideal: 640 },
      height: { ideal: 480 },
      frameRate: { ideal: 10, max: 15 },
      facingMode: "user",
    },
  ) as MediaTrackConstraints;
  wgObject(video);
  if (v.signal !== undefined && !(v.signal instanceof AbortSignal))
    throw new WebGazerError("input");
  return {
    source,
    signal: v.signal as AbortSignal | undefined,
    bootstrapUrl:
      v.bootstrapUrl === undefined ? undefined : url(v.bootstrapUrl),
    frameUrl: v.frameUrl === undefined ? undefined : url(v.frameUrl),
    profile: {
      kind: "webcam-gaze-estimate",
      sdkContract: "webgazer@3.5.3",
      observedSdkVersion: null,
      runtime: {
        scriptUrl: url(runtime.scriptUrl),
        solutionPath: url(runtime.solutionPath),
      },
      regression: regression as "ridge" | "weightedRidge",
      applyKalmanFilter: filter,
      persistence: false,
      automaticMouseCalibration: false,
      inference: "one-per-demand-after-one-startup-warmup",
      coordinateSpace: "css-viewport-pixels",
      confidenceAvailable: false,
      video,
      limits: {
        timeoutMs: integer(v.timeoutMs ?? 30000, 100, 120000),
        closeTimeoutMs: integer(v.closeTimeoutMs ?? 1000, 10, 5000),
        maxResultBytes: integer(v.maxResultBytes ?? 8388608, 1024, 67108864),
        maxInputPixels: integer(v.maxInputPixels ?? 2073600, 1, 16777216),
      },
    },
  };
}
function array(v: unknown, max: number): unknown[] {
  if (
    !Array.isArray(v) ||
    Object.getPrototypeOf(v) !== Array.prototype ||
    v.length > max
  )
    throw new WebGazerError("capacity");
  for (let i = 0; i < v.length; i++) {
    const d = Object.getOwnPropertyDescriptor(v, String(i));
    if (!d || !("value" in d)) throw new WebGazerError("format");
  }
  if (Reflect.ownKeys(v).length !== v.length + 1)
    throw new WebGazerError("format");
  return v;
}
export function snapshotWebGazerFrame(
  input: unknown,
  maxBytes = 8388608,
  copy = true,
): WebGazerNativeFrame {
  const v = exact(input, [
      "prediction",
      "elapsedTimeMs",
      "trackerPositions",
      "calibration",
    ]),
    budget = { bytes: 128, max: integer(maxBytes, 1024, 67108864) };
  function add(n: number) {
    budget.bytes += n;
    if (budget.bytes > budget.max) throw new WebGazerError("capacity");
  }
  const point = (p: unknown) => {
    const o = exact(p, ["x", "y"]);
    add(16);
    return { x: nativeNumber(o.x), y: nativeNumber(o.y) };
  };
  const prediction =
    v.prediction === null
      ? null
      : (() => {
          const p = exact(v.prediction, ["x", "y", "eyeFeatures", "all"]);
          return {
            x: nativeNumber(p.x),
            y: nativeNumber(p.y),
            eyeFeatures: eyes(p.eyeFeatures, budget, copy),
            all: array(p.all, 1).map((a) => (a === null ? null : point(a))),
          };
        })();
  const trackerPositions =
    v.trackerPositions === null
      ? null
      : array(v.trackerPositions, 478).map((p) => {
          const a = array(p, 3);
          if (a.length !== 3) throw new WebGazerError("format");
          add(24);
          return a.map((x) => nativeNumber(x)) as [number, number, number];
        });
  const calibration =
    v.calibration === null
      ? null
      : (() => {
          const c = exact(v.calibration, [
              "target",
              "recordRequested",
              "clickRowsBefore",
              "clickRowsAfter",
            ]),
            t = exact(c.target, ["x", "y", "eventType"]);
          if (
            c.recordRequested !== true ||
            !["click", "move"].includes(t.eventType as string)
          )
            throw new WebGazerError("format");
          return {
            target: {
              x: wgNumber(t.x),
              y: wgNumber(t.y),
              eventType: t.eventType as "click" | "move",
            },
            recordRequested: true as const,
            clickRowsBefore: integer(c.clickRowsBefore, 0, 50),
            clickRowsAfter: integer(c.clickRowsAfter, 0, 50),
          };
        })();
  return {
    prediction,
    elapsedTimeMs: wgNumber(v.elapsedTimeMs, 0),
    trackerPositions,
    calibration,
  };
}
function eyes(
  input: unknown,
  budget: { bytes: number; max: number },
  copy: boolean,
): WebGazerEyeFeatures {
  const v = exact(input, ["left", "right"]);
  function eye(input: unknown) {
    const e = exact(input, ["patch", "imagex", "imagey", "width", "height"]),
      width = integer(e.width, 1, 8192),
      height = integer(e.height, 1, 8192);
    // SDK ImageData is a browser-native class with prototype accessors. Read only its documented fields,never arbitrary SDK properties.
    const native =
      typeof ImageData !== "undefined" &&
      input !== null &&
      e.patch instanceof ImageData;
    if (
      native &&
      ["width", "height", "colorSpace"].some((k) =>
        Object.hasOwn(e.patch as object, k),
      )
    )
      throw new WebGazerError("format");
    const p = native
      ? Object.fromEntries(
          ["width", "height", "data", "colorSpace"].map((k) => [
            k,
            (() => {
              // Chromium memoizes ImageData.data as an own data property after its first access.
              const d = Object.getOwnPropertyDescriptor(e.patch as object, k);
              if (d && !("value" in d)) throw new WebGazerError("format");
              return d
                ? d.value
                : Object.getOwnPropertyDescriptor(
                    ImageData.prototype,
                    k,
                  )?.get?.call(e.patch);
            })(),
          ]),
        )
      : exact(e.patch, ["width", "height", "data"], ["colorSpace"]);
    const pw = integer(p.width, 1, 8192),
      ph = integer(p.height, 1, 8192),
      data = p.data;
    if (
      pw !== width ||
      ph !== height ||
      !(data instanceof Uint8ClampedArray) ||
      Object.getPrototypeOf(data) !== Uint8ClampedArray.prototype ||
      ["buffer", "byteLength", "byteOffset", "length"].some((k) =>
        Object.hasOwn(data, k),
      )
    )
      throw new WebGazerError("format");
    // Intrinsic getters avoid shadowed buffer/length accessors,subview/pool leaks and SharedArrayBuffer ownership.
    const proto = Object.getPrototypeOf(Uint8ClampedArray.prototype),
      get = (k: string) =>
        Object.getOwnPropertyDescriptor(proto, k)!.get!.call(data),
      buffer = get("buffer"),
      offset = get("byteOffset"),
      length = get("byteLength");
    if (
      !(buffer instanceof ArrayBuffer) ||
      Object.getPrototypeOf(buffer) !== ArrayBuffer.prototype ||
      Object.hasOwn(buffer, "byteLength") ||
      length !== width * height * 4
    )
      throw new WebGazerError("format");
    if (!copy && (offset !== 0 || buffer.byteLength !== length))
      throw new WebGazerError("format");
    budget.bytes += length + 64;
    if (budget.bytes > budget.max) throw new WebGazerError("capacity");
    const cs = p.colorSpace;
    if (cs !== undefined && cs !== "srgb" && cs !== "display-p3")
      throw new WebGazerError("format");
    return {
      imagex: wgNumber(e.imagex),
      imagey: wgNumber(e.imagey),
      width,
      height,
      patch: {
        width,
        height,
        data: copy
          ? new Uint8ClampedArray(buffer, offset, length).slice()
          : data,
        ...(cs === undefined
          ? {}
          : { colorSpace: cs as "srgb" | "display-p3" }),
      },
    };
  }
  return { left: eye(v.left), right: eye(v.right) };
}
export function snapshotWebGazerCalibration(
  input: unknown,
  maxBytes = 8388608,
  copy = true,
): readonly WebGazerCalibrationSample[] {
  const budget = { bytes: 64, max: integer(maxBytes, 1024, 67108864) };
  return array(input, 50).map((item) => {
    const v = exact(item, ["eyes", "screenPos", "type"]),
      p = array(v.screenPos, 2);
    if (v.type !== "click" || p.length !== 2) throw new WebGazerError("format");
    return {
      eyes: eyes(v.eyes, budget, copy),
      screenPos: [wgNumber(p[0]), wgNumber(p[1])] as const,
      type: "click" as const,
    };
  });
}
export function wgTransfers(value: unknown): Transferable[] {
  const out = new Set<ArrayBuffer>();
  function visit(v: unknown) {
    if (v instanceof Uint8ClampedArray) {
      out.add(v.buffer as ArrayBuffer);
      return;
    }
    if (Array.isArray(v)) v.forEach(visit);
    else if (v && typeof v === "object") Object.values(v).forEach(visit);
  }
  visit(value);
  return [...out];
}
