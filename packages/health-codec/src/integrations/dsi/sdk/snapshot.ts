import { createSource, type SourceIdentity } from "../../../core/index.js";
import {
  DsiSdkError as E,
  type DsiSdkMetadata,
  type DsiSdkChunk,
  type DsiSdkReading,
  type DsiSdkLimits,
} from "./types.js";
export function object(v: unknown, keys: readonly string[]) {
  if (
    !v ||
    typeof v !== "object" ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(v))
  )
    throw new E("input");
  const o: Record<string, unknown> = Object.create(null);
  for (const k of Reflect.ownKeys(v)) {
    const d = Object.getOwnPropertyDescriptor(v, k)!;
    if (
      typeof k !== "string" ||
      !keys.includes(k) ||
      !d.enumerable ||
      !("value" in d) ||
      d.value === undefined
    )
      throw new E("input");
    o[k] = d.value;
  }
  return o;
}
export function integer(v: unknown, min: number, max: number) {
  if (typeof v !== "number" || !Number.isSafeInteger(v) || v < min || v > max)
    throw new E("capacity");
  return v;
}
export function list(v: unknown, min: number, max: number): unknown[] {
  if (
    !Array.isArray(v) ||
    Object.getPrototypeOf(v) !== Array.prototype ||
    v.length < min ||
    v.length > max ||
    Reflect.ownKeys(v).length !== v.length + 1
  )
    throw new E("input");
  return Array.from({ length: v.length }, (_, i) => {
    const d = Object.getOwnPropertyDescriptor(v, String(i));
    if (!d || !d.enumerable || !("value" in d)) throw new E("input");
    return d.value;
  });
}
export function source(v: unknown) {
  const s = object(v, [
    "targetUserId",
    "connectionId",
    "deviceId",
    "transport",
  ]);
  for (const k of Object.keys(s))
    if (
      typeof s[k] !== "string" ||
      !s[k].length ||
      s[k].length > 256 ||
      /[\x00-\x1f\x7f]/.test(s[k])
    )
      throw new E("ownership");
  if (Object.keys(s).length !== 4) throw new E("ownership");
  return createSource(s as unknown as SourceIdentity);
}
export function same(a: SourceIdentity, b: SourceIdentity) {
  if (
    a.targetUserId !== b.targetUserId ||
    a.connectionId !== b.connectionId ||
    a.deviceId !== b.deviceId ||
    a.transport !== b.transport
  )
    throw new E("ownership");
}
const proto = Object.getPrototypeOf(Float64Array.prototype),
  buffer = Object.getOwnPropertyDescriptor(proto, "buffer")!.get!,
  length = Object.getOwnPropertyDescriptor(proto, "length")!.get!,
  backing = Object.getOwnPropertyDescriptor(
    ArrayBuffer.prototype,
    "byteLength",
  )!.get!;
function array(v: unknown, kind: object, max: number) {
  if (!ArrayBuffer.isView(v) || Object.getPrototypeOf(v) !== kind)
    throw new E("format");
  const b = buffer.call(v);
  if (!(b instanceof ArrayBuffer) || backing.call(b) > max)
    throw new E("capacity");
  return length.call(v) as number;
}
export function limits(v: DsiSdkLimits = {}) {
  const o = object(v, ["maxSamples", "maxValues", "maxRetainedBytes"]);
  return Object.freeze({
    maxSamples: integer(o.maxSamples ?? 4096, 1, 65536),
    maxValues: integer(o.maxValues ?? 262144, 1, 1048576),
    maxRetainedBytes: integer(o.maxRetainedBytes ?? 8388608, 1024, 67108864),
  });
}
const checked = new WeakSet<object>();
/** Own one bounded native C string DTO; preserve NULL, empty and invalid UTF8 distinctly. */
export function snapshotDsiSdkText(
  input: import("./types.js").DsiSdkText,
  maximum = 4096,
) {
  integer(maximum, 1, 16384);
  const t = object(input, ["bytes", "utf8"]);
  if (t.bytes === null) {
    if (t.utf8 !== null) throw new E("format");
    return Object.freeze({ bytes: null, utf8: null });
  }
  const n = array(t.bytes, Uint8Array.prototype, 262144);
  if (n > maximum) throw new E("capacity");
  const bytes = new Uint8Array(n);
  Uint8Array.prototype.set.call(bytes, t.bytes as Uint8Array);
  if (bytes.includes(0)) throw new E("format");
  let utf8: string | null;
  try {
    utf8 = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
      bytes,
    );
  } catch {
    utf8 = null;
  }
  if (t.utf8 !== utf8) throw new E("format");
  return Object.freeze({ bytes, utf8 });
}
/** Own complete native metadata once; original strings remain bytes even when invalid UTF8. */
export function validateDsiSdkMetadata(
  input: DsiSdkMetadata,
  expected?: SourceIdentity,
): Readonly<DsiSdkMetadata> {
  if (checked.has(input)) {
    if (expected) same(input.source, expected);
    return input;
  }
  const m = object(input, [
    "profile",
    "source",
    "serialNumber",
    "apiVersion",
    "port",
    "firmware",
    "info",
    "montage",
    "reference",
    "factoryReference",
    "sampleRateHz",
    "sensorCount",
    "filterMode",
    "acquisitionMode",
    "impedanceDriverMode",
    "analogResetMode",
    "channels",
    "sources",
    "clock",
  ]);
  if (
    m.profile !== "dsi-c-api-1.13.1-signal" ||
    m.apiVersion !== "1.13.1" ||
    m.clock !== "sdk-callback-packet-seconds-origin-unverified" ||
    typeof m.sampleRateHz !== "number"
  )
    throw new E("metadata");
  const identity = source(m.source);
  if (expected) same(identity, expected);
  let retained = 0,
    owned = 0;
  const text = (v: unknown, maximum = 1024) => {
    const t = object(v, ["bytes", "utf8"]);
    if (t.bytes === null) {
      if (t.utf8 !== null) throw new E("format");
      return Object.freeze({ bytes: null, utf8: null });
    }
    const n = array(t.bytes, Uint8Array.prototype, 262144);
    if (n > maximum) throw new E("capacity");
    retained += backing.call(buffer.call(t.bytes));
    owned += n;
    if (retained > 262144 || owned > 262144) throw new E("capacity");
    return snapshotDsiSdkText(
      t as unknown as import("./types.js").DsiSdkText,
      maximum,
    );
  };
  // Every native C string uses one byte/text DTO; text is independently checked.
  const channels = list(m.channels, 0, 256).map((v, i) => {
    const c = object(v, [
      "channelIndex",
      "name",
      "expression",
      "isReferentialEeg",
      "isTrigger",
    ]);
    if (c.channelIndex !== i) throw new E("metadata");
    return Object.freeze({
      channelIndex: i,
      name: text(c.name),
      expression: text(c.expression),
      isReferentialEeg: integer(c.isReferentialEeg, -2147483648, 2147483647),
      isTrigger: integer(c.isTrigger, -2147483648, 2147483647),
    });
  });
  const sources = list(m.sources, 0, 256).map((v, i) => {
    const s = object(v, [
      "sourceIndex",
      "name",
      "isTrigger",
      "isSensor",
      "isReferentialEeg",
      "isFactoryReference",
      "isCommonModeSignal",
      "gain",
      "dcOffset",
    ]);
    if (
      s.sourceIndex !== i ||
      typeof s.gain !== "number" ||
      typeof s.dcOffset !== "number"
    )
      throw new E("metadata");
    return Object.freeze({
      sourceIndex: i,
      name: text(s.name),
      isTrigger: integer(s.isTrigger, -2147483648, 2147483647),
      isSensor: integer(s.isSensor, -2147483648, 2147483647),
      isReferentialEeg: integer(s.isReferentialEeg, -2147483648, 2147483647),
      isFactoryReference: integer(
        s.isFactoryReference,
        -2147483648,
        2147483647,
      ),
      isCommonModeSignal: integer(
        s.isCommonModeSignal,
        -2147483648,
        2147483647,
      ),
      gain: s.gain,
      dcOffset: s.dcOffset,
    });
  });
  if (channels.length + sources.length > 256) throw new E("capacity");
  const result = Object.freeze({
    ...m,
    source: identity,
    serialNumber: integer(m.serialNumber, 0, 4294967295),
    sensorCount: integer(m.sensorCount, 0, 4294967295),
    filterMode: integer(m.filterMode, -2147483648, 2147483647),
    acquisitionMode: integer(m.acquisitionMode, -2147483648, 2147483647),
    impedanceDriverMode: integer(
      m.impedanceDriverMode,
      -2147483648,
      2147483647,
    ),
    analogResetMode: integer(m.analogResetMode, -2147483648, 2147483647),
    port: text(m.port),
    firmware: text(m.firmware),
    info: text(m.info, 16384),
    montage: text(m.montage),
    reference: text(m.reference),
    factoryReference: text(m.factoryReference),
    channels: Object.freeze(channels),
    sources: Object.freeze(sources),
  }) as unknown as Readonly<DsiSdkMetadata>;
  checked.add(result);
  return result;
}
/** Validate the borrowed batch without copying signal storage. Does not confer ownership. */
export function validateDsiSdkChunk(
  input: DsiSdkChunk,
  metadata: DsiSdkMetadata,
  bounds: DsiSdkLimits = {},
  previous?: number,
): DsiSdkChunk {
  const l = limits(bounds),
    m = validateDsiSdkMetadata(metadata),
    v = object(input, [
      "source",
      "sequence",
      "receivedTimeNs",
      "sampleCount",
      "samples",
      "queue",
    ]),
    identity = source(v.source);
  if (
    !m.channels.length ||
    !Number.isFinite(m.sampleRateHz) ||
    m.sampleRateHz <= 0 ||
    m.sampleRateHz > 1000000
  )
    throw new E("metadata");
  same(identity, m.source);
  const sequence = integer(v.sequence, 0, Number.MAX_SAFE_INTEGER);
  if (
    previous !== undefined &&
    sequence <= integer(previous, 0, Number.MAX_SAFE_INTEGER)
  )
    throw new E("sequence");
  if (
    typeof v.receivedTimeNs !== "bigint" ||
    v.receivedTimeNs < 0n ||
    v.receivedTimeNs > 18446744073709551615n
  )
    throw new E("format");
  const sampleCount = integer(v.sampleCount, 1, l.maxSamples),
    width = m.channels.length + m.sources.length + 1,
    count = integer(sampleCount * width, 1, l.maxValues);
  if (
    array(v.samples, Float64Array.prototype, l.maxRetainedBytes) !== count ||
    count * 16 > l.maxRetainedBytes
  )
    throw new E("capacity");
  const q = object(v.queue, [
      "bufferedSamples",
      "capacitySamples",
      "highWaterSamples",
      "observedCallbacks",
      "overflowed",
    ]),
    capacitySamples = integer(q.capacitySamples, 1, 65536),
    bufferedSamples = integer(q.bufferedSamples, 0, capacitySamples),
    highWaterSamples = integer(q.highWaterSamples, 1, capacitySamples);
  if (
    q.overflowed !== false ||
    highWaterSamples < sampleCount + bufferedSamples ||
    typeof q.observedCallbacks !== "bigint" ||
    q.observedCallbacks < BigInt(sampleCount + bufferedSamples)
  )
    throw new E("format");
  for (let i = width - 1; i < count; i += width)
    if (!Number.isFinite((v.samples as Float64Array)[i])) throw new E("format");
  return {
    source: identity,
    sequence,
    receivedTimeNs: v.receivedTimeNs,
    sampleCount,
    samples: v.samples as Float64Array,
    queue: {
      bufferedSamples,
      capacitySamples,
      highWaterSamples,
      observedCallbacks: q.observedCallbacks,
      overflowed: false,
    },
  };
}
/** Own the original batch once; common projections share the resulting rows. */
export function snapshotDsiSdkChunk(
  input: DsiSdkChunk,
  metadata: DsiSdkMetadata,
  bounds: DsiSdkLimits = {},
  previous?: number,
): DsiSdkReading {
  const m = validateDsiSdkMetadata(metadata),
    v = validateDsiSdkChunk(input, m, bounds, previous),
    { sampleCount } = v,
    width = m.channels.length + m.sources.length + 1,
    count = v.samples.length;
  const samples = new Float64Array(count);
  Float64Array.prototype.set.call(samples, v.samples);
  const rows = Array.from(
    { length: width },
    () => new Float64Array(sampleCount),
  );
  for (let i = 0; i < sampleCount; i++)
    for (let j = 0; j < width; j++) rows[j][i] = samples[i * width + j];
  return {
    ...v,
    samples,
    metadata: m,
    channelRows: rows.slice(0, m.channels.length),
    sourceRows: rows.slice(m.channels.length, -1),
    packetTimes: rows[width - 1],
  };
}
