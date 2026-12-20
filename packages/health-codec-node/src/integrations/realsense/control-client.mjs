import {
  RealSenseError,
  realSenseObject,
  realSenseInteger,
  realSenseText,
} from "health-codec/local/realsense";
export function writableOptions(value = []) {
  const result = [];
  // Validate descriptors without invoking accessors, including array members.
  if (
    !Array.isArray(value) ||
    value.length > 64 ||
    Reflect.ownKeys(value).length !== value.length + 1
  )
    throw new RealSenseError("input");
  for (let i = 0; i < value.length; i++) {
    const d = Object.getOwnPropertyDescriptor(value, String(i));
    if (!d?.enumerable || !("value" in d)) throw new RealSenseError("input");
    const o = realSenseObject(d.value, ["sensorIndex", "optionId"]);
    result.push(
      Object.freeze({
        sensorIndex: realSenseInteger(o.sensorIndex, 0, 15),
        optionId: realSenseInteger(o.optionId, 0, 1023),
      }),
    );
  }
  if (
    new Set(result.map((o) => `${o.sensorIndex}:${o.optionId}`)).size !==
    result.length
  )
    throw new RealSenseError("input");
  return Object.freeze(result);
}
function enumeration(v) {
  const o = realSenseObject(v, ["id", "name"]);
  return {
    id: realSenseInteger(o.id, 0, 1023),
    name: realSenseText(o.name, 256),
  };
}
function scalar(v) {
  if (typeof v !== "number") throw new RealSenseError("format");
  return v;
}
function boolean(v) {
  if (typeof v !== "boolean") throw new RealSenseError("format");
  return v;
}
function option(v, sensorIndex, optionId) {
  const o = realSenseObject(v, [
    "sensorIndex",
    "option",
    "readOnly",
    "value",
    "description",
    "valueDescription",
    "range",
  ]);
  if (o.sensorIndex !== sensorIndex || o.option?.id !== optionId)
    throw new RealSenseError("ownership");
  const r = realSenseObject(o.range, ["min", "max", "step", "default"]);
  return {
    sensorIndex,
    option: enumeration(o.option),
    readOnly: boolean(o.readOnly),
    value: scalar(o.value),
    description: realSenseText(o.description, 8192),
    valueDescription:
      o.valueDescription === null
        ? null
        : realSenseText(o.valueDescription, 8192),
    range: Object.fromEntries(
      Object.entries(r).map(([k, v]) => [k, scalar(v)]),
    ),
  };
}
function playback(v) {
  const o = realSenseObject(v, [
    "status",
    "positionNs",
    "durationUs",
    "realTime",
  ]);
  if (
    !(typeof o.positionNs === "bigint"
      ? o.positionNs >= 0n && o.positionNs <= 18446744073709551615n
      : Number.isSafeInteger(o.positionNs) && o.positionNs >= 0)
  )
    throw new RealSenseError("format");
  return {
    status: enumeration(o.status),
    positionNs: o.positionNs,
    durationUs: realSenseInteger(o.durationUs),
    realTime: boolean(o.realTime),
  };
}
export function controlClient({ pipe, ready, options: o, failed }) {
  const selected = new Set(o.streams.map((s) => s.sensorIndex));
  const invoke = async (method, args) => {
    let value = {};
    try {
      if (["listOptions", "getOption", "setOption"].includes(method)) {
        if (args.length !== 1) throw new RealSenseError("input");
        value = realSenseObject(
          args[0],
          method === "listOptions"
            ? ["sensorIndex", "offset", "limit"]
            : method === "getOption"
              ? ["sensorIndex", "optionId"]
              : ["sensorIndex", "optionId", "value"],
        );
        realSenseInteger(value.sensorIndex, 0, 15);
        if (!selected.has(value.sensorIndex))
          throw new RealSenseError("ownership");
        if (method === "listOptions") {
          realSenseInteger(value.offset, 0, 1024);
          realSenseInteger(value.limit, 1, 128);
        } else realSenseInteger(value.optionId, 0, 1023);
        if (method === "setOption") {
          if (typeof value.value !== "number" || !Number.isFinite(value.value))
            throw new RealSenseError("input");
          if (
            !o.writableOptions.some(
              (p) =>
                p.sensorIndex === value.sensorIndex &&
                p.optionId === value.optionId,
            )
          )
            throw new RealSenseError("ownership");
        }
      } else if (method.startsWith("playback")) {
        if (!o.playback) throw new RealSenseError("unsupported");
        if (args.length) throw new RealSenseError("input");
      } else if (method.startsWith("recording")) {
        if (!o.recording) throw new RealSenseError("unsupported");
        if (args.length) throw new RealSenseError("input");
      }
    } catch (e) {
      throw e instanceof RealSenseError &&
        ["ownership", "unsupported"].includes(e.code)
        ? e
        : new RealSenseError("input");
    }
    await ready;
    let rejected;
    try {
      const response = await pipe.request("control", { method, value });
      if (
        response?.rejected &&
        Object.keys(response).length === 1 &&
        ["input", "ownership", "unsupported"].includes(response.rejected)
      ) {
        rejected = response.rejected;
        throw new RealSenseError(rejected);
      }
      if (method === "listOptions") {
        const r = realSenseObject(response, [
          "sensorIndex",
          "offset",
          "total",
          "options",
        ]);
        realSenseInteger(r.total, 0, 1024);
        if (
          r.sensorIndex !== value.sensorIndex ||
          r.offset !== value.offset ||
          !Array.isArray(r.options) ||
          r.options.length !==
            Math.max(0, Math.min(value.limit, r.total - value.offset))
        )
          throw new RealSenseError("format");
        return { ...r, options: r.options.map(enumeration) };
      }
      if (method === "getOption" || method === "setOption")
        return option(response, value.sensorIndex, value.optionId);
      if (method.startsWith("playback")) return playback(response);
      const r = realSenseObject(response, ["paused"]);
      if (r.paused !== (method === "recordingPause"))
        throw new RealSenseError("format");
      return r;
    } catch (e) {
      if (e.code === "busy" || e.code === rejected) throw e;
      return failed(e);
    }
  };
  return Object.freeze(
    Object.fromEntries(
      [
        "listOptions",
        "getOption",
        "setOption",
        "playbackStatus",
        "playbackPause",
        "playbackResume",
        "recordingPause",
        "recordingResume",
      ].map((method) => [method, (...args) => invoke(method, args)]),
    ),
  );
}
