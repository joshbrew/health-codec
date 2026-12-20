import {
  OrbbecError,
  orbbecObject,
  orbbecArray,
  orbbecInteger,
  orbbecEnum,
  orbbecText,
} from "health-codec/local/orbbec";
export function writableProperties(value = []) {
  const out = orbbecArray(value, 64).map((v) => {
    const o = orbbecObject(v, ["propertyId", "kind"]);
    if (!["bool", "int", "float"].includes(o.kind))
      throw new OrbbecError("input");
    return Object.freeze({
      propertyId: orbbecInteger(o.propertyId, 0, 2147483647),
      kind: o.kind,
    });
  });
  if (new Set(out.map((x) => x.propertyId)).size !== out.length)
    throw new OrbbecError("input");
  return Object.freeze(out);
}
function uint64(v) {
  if (typeof v === "bigint" && v >= 0n && v < 1n << 64n) return v;
  return orbbecInteger(v);
}
function scalar(v, kind) {
  if (kind === "bool") {
    if (typeof v !== "boolean") throw new OrbbecError("format");
    return v;
  }
  if (kind === "int") return orbbecInteger(v, -2147483648, 2147483647);
  if (typeof v !== "number") throw new OrbbecError("format");
  return v;
}
function property(v) {
  const o = orbbecObject(v, ["id", "name", "nativeType", "permission", "kind"]);
  if (o.kind !== null && !["bool", "int", "float"].includes(o.kind))
    throw new OrbbecError("format");
  return {
    id: orbbecInteger(o.id, 0, 2147483647),
    name: orbbecText(o.name, 8192),
    nativeType: orbbecEnum(o.nativeType),
    permission: orbbecEnum(o.permission),
    kind: o.kind,
  };
}
function playback(v) {
  const o = orbbecObject(v, ["status", "positionMs", "durationMs"]);
  return {
    status: orbbecEnum(o.status),
    positionMs: uint64(o.positionMs),
    durationMs: uint64(o.durationMs),
  };
}
export function controlClient({ pipe, ready, options: o, failed }) {
  const invoke = async (method, args) => {
    let value = {};
    try {
      if (method === "listProperties") {
        if (args.length !== 1) throw new OrbbecError("input");
        value = orbbecObject(args[0], ["offset", "limit"]);
        orbbecInteger(value.offset, 0, 4096);
        orbbecInteger(value.limit, 1, 128);
      } else if (method === "getProperty" || method === "setProperty") {
        if (args.length !== 1) throw new OrbbecError("input");
        value = orbbecObject(
          args[0],
          method === "getProperty"
            ? ["propertyId"]
            : ["propertyId", "kind", "value"],
        );
        orbbecInteger(value.propertyId, 0, 2147483647);
        if (method === "setProperty") {
          if (!["bool", "int", "float"].includes(value.kind))
            throw new OrbbecError("input");
          if (
            !o.writableProperties.some(
              (p) => p.propertyId === value.propertyId && p.kind === value.kind,
            )
          )
            throw new OrbbecError("ownership");
          scalar(value.value, value.kind);
          if (value.kind === "float" && !Number.isFinite(value.value))
            throw new OrbbecError("input");
        }
      } else if (method.startsWith("playback")) {
        if (!o.playback) throw new OrbbecError("unsupported");
        if (method === "playbackSetRate") {
          if (
            args.length !== 1 ||
            typeof args[0] !== "number" ||
            !Number.isFinite(args[0]) ||
            args[0] < 0.01 ||
            args[0] > 16
          )
            throw new OrbbecError("input");
          value = { rate: args[0] };
        } else if (args.length) throw new OrbbecError("input");
      } else {
        if (args.length) throw new OrbbecError("input");
        if (method.startsWith("recording") && !o.recording)
          throw new OrbbecError("unsupported");
      }
    } catch (e) {
      throw e instanceof OrbbecError &&
        ["ownership", "unsupported"].includes(e.code)
        ? e
        : new OrbbecError("input");
    }
    await ready;
    let rejected;
    try {
      const r = await pipe.request("control", { method, value });
      if (
        r?.rejected &&
        Object.keys(r).length === 1 &&
        ["input", "ownership", "unsupported"].includes(r.rejected)
      ) {
        rejected = r.rejected;
        throw new OrbbecError(rejected);
      }
      if (method === "listProperties") {
        const x = orbbecObject(r, ["offset", "total", "properties"]);
        orbbecInteger(x.total, 0, 4096);
        const properties = orbbecArray(x.properties, value.limit).map(property);
        if (
          x.offset !== value.offset ||
          properties.length !==
            Math.max(0, Math.min(value.limit, x.total - value.offset))
        )
          throw new OrbbecError("format");
        return { ...x, properties };
      }
      if (method === "getProperty" || method === "setProperty") {
        const x = orbbecObject(r, ["property", "value", "range"]),
          p = property(x.property);
        if (
          p.id !== value.propertyId ||
          p.kind === null ||
          (method === "setProperty" && p.kind !== value.kind)
        )
          throw new OrbbecError("ownership");
        const range =
          x.range === null && o.sdk === "v1" && p.kind === "bool"
            ? null
            : orbbecObject(x.range, [
                "current",
                "min",
                "max",
                "step",
                "default",
              ]);
        return {
          property: p,
          value: scalar(x.value, p.kind),
          range:
            range === null
              ? null
              : Object.fromEntries(
                  Object.entries(range).map(([k, v]) => [k, scalar(v, p.kind)]),
                ),
        };
      }
      if (method === "getDeviceState") {
        const x = orbbecObject(r, ["state"]);
        return { state: uint64(x.state) };
      }
      if (method.startsWith("playback")) return playback(r);
      const x = orbbecObject(r, ["paused"]);
      if (x.paused !== (method === "recordingPause"))
        throw new OrbbecError("format");
      return x;
    } catch (e) {
      if (e.code === "busy" || e.code === rejected) throw e;
      return failed(e);
    }
  };
  return Object.freeze(
    Object.fromEntries(
      [
        "listProperties",
        "getProperty",
        "setProperty",
        "getDeviceState",
        "playbackStatus",
        "playbackPause",
        "playbackResume",
        "playbackSetRate",
        "recordingPause",
        "recordingResume",
      ].map((method) => [method, (...args) => invoke(method, args)]),
    ),
  );
}
