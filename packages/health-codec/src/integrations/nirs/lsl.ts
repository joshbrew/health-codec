import { createSource } from "../../core/index.js";
import type { SourceIdentity } from "../../core/index.js";
import type {
  BridgeBatch,
  BridgeDescriptor,
  BridgeChannel,
  BridgeValues,
  LslDescriptor,
} from "../../bridges/types.js";
import { pullDevice } from "../../api/pull.js";
import type { PullConnection } from "../../api/pull.js";
export type NirsQuantity =
  | "intensity"
  | "opticalDensity"
  | "oxyHemoglobin"
  | "deoxyHemoglobin"
  | "totalHemoglobin"
  | "saturation"
  | "auxiliary"
  | "unknown";
export interface NirsChannel {
  readonly key: string;
  readonly quantity: NirsQuantity;
  /** Exact native descriptor unit,including empty string when unknown. No conversion or guessed scaling. */ readonly unit: string;
  readonly sourceId?: string;
  readonly detectorId?: string;
  readonly wavelengthNm?: number;
  /** Source-specific quality/status channel keys. These are not interpreted as a universal quality threshold. */ readonly qualityKeys?: readonly string[];
}
export interface NirsOptode {
  readonly id: string;
  readonly position:
    readonly [number, number] | readonly [number, number, number];
  readonly label?: string;
}
export interface NirsProbe {
  readonly lengthUnit: string;
  readonly coordinateSystem?: string;
  readonly sources: readonly NirsOptode[];
  readonly detectors: readonly NirsOptode[];
  readonly landmarks?: readonly NirsOptode[];
}
export interface NirsConfig {
  /** Select an observed native UID. No fallback by a guessed manufacturer/stream name. */ readonly uid: string;
  /** Host-declared provenance,not firmware/model attestation. */ readonly vendor?: string;
  readonly channels: readonly NirsChannel[];
  readonly probe?: NirsProbe;
}
type NumericValues = Exclude<BridgeValues, readonly string[]>;
type NirsValues<Spec extends NirsChannel> = Spec extends NirsChannel
  ? "auxiliary" extends Spec["quantity"]
    ? BridgeValues
    : "unknown" extends Spec["quantity"]
      ? BridgeValues
      : NumericValues
  : never;
export type NirsChannelData<Spec extends NirsChannel = NirsChannel> = Omit<
  BridgeChannel,
  "values"
> & { readonly nirs: Readonly<Spec>; readonly values: NirsValues<Spec> };
export type NirsReading<Config extends NirsConfig = NirsConfig> = Omit<
  BridgeBatch,
  "channels"
> & {
  readonly channels: readonly NirsChannelData<Config["channels"][number]>[];
  readonly nirs: {
    readonly config: Readonly<Config>;
    readonly descriptor: Readonly<LslDescriptor>;
  };
};
export interface NirsLslConnection extends PullConnection {
  readonly ready: Promise<{
    readonly descriptors: readonly BridgeDescriptor[];
    readonly source?: SourceIdentity;
  }>;
  readonly source?: SourceIdentity;
  read(): Promise<BridgeBatch | null>;
}
export interface NirsDeviceOptions<
  Input,
  Connection extends NirsLslConnection,
> {
  readonly connect: (
    input: Input,
    signal: AbortSignal,
  ) => Connection | Promise<Connection>;
  readonly emptyPollMs?: number;
  readonly maxEmptyPollMs?: number;
  readonly maxSamples?: number;
  readonly maxPoints?: number;
  readonly maxRetainedBytes?: number;
  /** Optional source-specific check of the immutable, bounded native descriptor.
   * Runs inside owned setup, before readiness; a rejection closes the session.
   * No waveform read/prefetch is required to validate publisher metadata. */
  readonly validateDescriptor?: (
    descriptor: Readonly<LslDescriptor>,
  ) => void | Promise<void>;
}
const quantities = new Set<NirsQuantity>([
  "intensity",
  "opticalDensity",
  "oxyHemoglobin",
  "deoxyHemoglobin",
  "totalHemoglobin",
  "saturation",
  "auxiliary",
  "unknown",
]);
function text(v: unknown, max = 1024, empty = false): string {
  if (
    typeof v !== "string" ||
    (!empty && !v.length) ||
    v.length > max ||
    /[\x00-\x1f\x7f]/.test(v)
  )
    throw new TypeError("Invalid NIRS metadata");
  return v;
}
function integer(v: unknown, min: number, max: number): number {
  if (!Number.isSafeInteger(v) || (v as number) < min || (v as number) > max)
    throw new RangeError("Invalid NIRS bounds");
  return v as number;
}
function finite(v: unknown): number {
  if (typeof v !== "number" || !Number.isFinite(v))
    throw new TypeError("Invalid NIRS numeric metadata");
  return v;
}
function freeze<T>(v: T): Readonly<T> {
  if (v && typeof v === "object") {
    for (const child of Object.values(v))
      if (child && typeof child === "object") freeze(child);
    Object.freeze(v);
  }
  return v;
}
/** Snapshot explicit optode/channel declarations; metadata never authorizes a participant or turns intensity into hemoglobin. */
export function validateNirsConfig<const Config extends NirsConfig>(
  input: Config,
): Readonly<Config> {
  text(input.uid);
  if (input.vendor !== undefined) text(input.vendor, 256);
  if (
    !Array.isArray(input.channels) ||
    !input.channels.length ||
    input.channels.length > 4096
  )
    throw new RangeError("Invalid NIRS channel count");
  const keys = new Set<string>();
  for (const ch of input.channels) {
    text(ch.key, 256);
    text(ch.unit, 128, true);
    if (keys.has(ch.key) || !quantities.has(ch.quantity))
      throw new TypeError("Invalid NIRS channel declaration");
    keys.add(ch.key);
    for (const id of [ch.sourceId, ch.detectorId])
      if (id !== undefined) text(id, 256);
    if (ch.wavelengthNm !== undefined && finite(ch.wavelengthNm) <= 0)
      throw new RangeError("Invalid NIRS wavelength");
    if (ch.qualityKeys !== undefined) {
      if (
        !Array.isArray(ch.qualityKeys) ||
        ch.qualityKeys.length > 64 ||
        new Set(ch.qualityKeys).size !== ch.qualityKeys.length
      )
        throw new TypeError("Invalid NIRS quality declaration");
      for (const key of ch.qualityKeys) text(key, 256);
    }
  }
  if (input.probe) {
    text(input.probe.lengthUnit, 128);
    if (input.probe.coordinateSystem !== undefined)
      text(input.probe.coordinateSystem, 256);
    const collect = (rows: readonly NirsOptode[]) => {
      if (!Array.isArray(rows) || rows.length > 4096)
        throw new RangeError("Invalid NIRS geometry count");
      const ids = new Set<string>();
      for (const row of rows) {
        text(row.id, 256);
        if (
          ids.has(row.id) ||
          !Array.isArray(row.position) ||
          ![2, 3].includes(row.position.length)
        )
          throw new TypeError("Invalid NIRS optode geometry");
        ids.add(row.id);
        row.position.forEach(finite);
        if (row.label !== undefined) text(row.label, 256);
      }
      return ids;
    };
    const sources = collect(input.probe.sources),
      detectors = collect(input.probe.detectors);
    if (input.probe.landmarks) collect(input.probe.landmarks);
    for (const ch of input.channels)
      if (
        (ch.sourceId !== undefined && !sources.has(ch.sourceId)) ||
        (ch.detectorId !== undefined && !detectors.has(ch.detectorId))
      )
        throw new TypeError("NIRS optode is absent from declared probe");
  }
  let snapshot: Config;
  try {
    const serialized = JSON.stringify(input);
    if (serialized.length > 524288) throw new RangeError();
    snapshot = structuredClone(input);
  } catch {
    throw new TypeError("Invalid or over-budget NIRS configuration");
  }
  return freeze(snapshot);
}
interface State {
  descriptor: Readonly<LslDescriptor>;
  source: Readonly<SourceIdentity>;
  indexes: readonly number[];
  lastSequence?: number;
}
const constructors = {
  float32: Float32Array,
  double64: Float64Array,
  int8: Int8Array,
  int16: Int16Array,
  int32: Int32Array,
  int64: BigInt64Array,
};
function validateLslMetadata(d: BridgeDescriptor) {
  text(d.id);
  text(d.clockId);
  text(d.name, 4096);
  text(d.metadata.sourceId, 4096, true);
  text(d.metadata.type, 4096, true);
  integer(d.metadata.libraryVersion, 0, 1000000);
  if (
    d.metadata.xml !== undefined &&
    (typeof d.metadata.xml !== "string" ||
      d.metadata.xml.length > 1048576 ||
      d.metadata.xml.includes("\0"))
  )
    throw new TypeError("Invalid NIRS native XML metadata");
}
/** One explicit LSL inlet,zero waveform copies,no prefetch or implicit clock/physiological conversion. Node/browser worker sessions can supply the same structural boundary. */
export function nirsDevice<
  const Config extends NirsConfig,
  Input,
  Connection extends NirsLslConnection,
>(input: Config, options: NirsDeviceOptions<Input, Connection>) {
  options = { ...options };
  if (
    options.validateDescriptor !== undefined &&
    typeof options.validateDescriptor !== "function"
  )
    throw new TypeError("Invalid NIRS descriptor validator");
  const config = validateNirsConfig(input),
    maxSamples = integer(options.maxSamples ?? 4096, 1, 65536),
    maxPoints = integer(options.maxPoints ?? 262144, 1, 16777216),
    maxBytes = integer(options.maxRetainedBytes ?? 8388608, 1024, 67108864),
    states = new WeakMap<Connection, State>();
  const select = (
    batch: BridgeBatch,
    connection: Connection,
  ): NirsReading<Config> => {
    const state = states.get(connection);
    if (!state) throw new TypeError("NIRS source has not been validated");
    const d = state.descriptor;
    for (const key of [
      "targetUserId",
      "connectionId",
      "deviceId",
      "transport",
    ] as const)
      if (batch.source[key] !== state.source[key])
        throw new TypeError("NIRS participant/source changed");
    if (
      batch.streamId !== d.id ||
      batch.clockId !== d.clockId ||
      batch.sampleRateHz !== d.sampleRateHz ||
      !Array.isArray(batch.channels) ||
      batch.channels.length !== d.channels.length ||
      !(batch.timestamps instanceof Float64Array)
    )
      throw new TypeError("NIRS native descriptor changed");
    const n = integer(batch.timestamps.length, 1, maxSamples);
    integer(n * batch.channels.length, 1, maxPoints);
    integer(batch.sequence, 0, Number.MAX_SAFE_INTEGER);
    if (
      state.lastSequence !== undefined &&
      batch.sequence <= state.lastSequence
    )
      throw new TypeError("NIRS source sequence regressed");
    let bytes = 0;
    const buffers = new Set<ArrayBufferLike>([batch.timestamps.buffer]);
    for (const timestamp of batch.timestamps) finite(timestamp);
    const numeric = (v: unknown) =>
      v instanceof Float32Array ||
      v instanceof Float64Array ||
      v instanceof Int8Array ||
      v instanceof Int16Array ||
      v instanceof Int32Array ||
      v instanceof BigInt64Array;
    for (let i = 0; i < batch.channels.length; i++) {
      const c = batch.channels[i],
        expected = d.channels[i];
      if (
        c.key !== expected.key ||
        c.unit !== expected.unit ||
        (c.label !== undefined && c.label !== expected.label) ||
        c.values.length !== n
      )
        throw new TypeError("NIRS native channel changed");
      if (d.metadata.format === "string") {
        if (!Array.isArray(c.values))
          throw new TypeError("NIRS native format changed");
        for (const s of c.values) {
          if (typeof s !== "string" || s.length > 65536)
            throw new TypeError("Invalid NIRS native marker");
          bytes += s.length * 2;
          if (bytes > maxBytes)
            throw new RangeError("NIRS retained bytes exceeded");
        }
      } else {
        const Type = constructors[d.metadata.format];
        if (!(c.values instanceof Type))
          throw new TypeError("NIRS native format changed");
        buffers.add((c.values as NumericValues).buffer);
      }
    }
    for (const buffer of buffers) {
      bytes += buffer.byteLength;
      if (bytes > maxBytes)
        throw new RangeError("NIRS retained bytes exceeded");
    }
    const channels = config.channels.map((ch, i) => {
      const native = batch.channels[state.indexes[i]];
      if (
        ch.quantity !== "auxiliary" &&
        ch.quantity !== "unknown" &&
        !numeric(native.values)
      )
        throw new TypeError("NIRS optical values are not numeric");
      return { ...native, nirs: ch };
    });
    state.lastSequence = batch.sequence;
    return {
      ...batch,
      channels,
      nirs: { config, descriptor: d },
    } as unknown as NirsReading<Config>;
  };
  const routes = {
    nirs: { read: (connection: Connection) => connection.read(), select },
  };
  return pullDevice<Input, Connection, BridgeBatch, typeof routes>({
    id: "nirs-lsl",
    transport: "lsl",
    connect: options.connect,
    emptyPollMs: options.emptyPollMs,
    maxEmptyPollMs: options.maxEmptyPollMs,
    validate: async (connection: Connection) => {
      const ready = await connection.ready;
      if (!Array.isArray(ready.descriptors) || ready.descriptors.length !== 1)
        throw new TypeError("Select exactly one NIRS LSL source");
      const d = ready.descriptors[0];
      if (
        d.kind !== "lsl" ||
        d.metadata.uid !== config.uid ||
        typeof d.metadata.format !== "string" ||
        ![
          "float32",
          "double64",
          "int8",
          "int16",
          "int32",
          "int64",
          "string",
        ].includes(d.metadata.format) ||
        !Array.isArray(d.channels) ||
        !d.channels.length ||
        d.channels.length > 4096 ||
        finite(d.sampleRateHz) < 0
      )
        throw new TypeError("NIRS LSL descriptor does not match");
      validateLslMetadata(d);
      const source = createSource(connection.source ?? ready.source!);
      const keys = new Map<string, number>();
      for (let i = 0; i < d.channels.length; i++) {
        const ch = d.channels[i];
        text(ch.key, 256);
        text(ch.unit, 128, true);
        if (keys.has(ch.key))
          throw new TypeError("Duplicate NIRS native channels");
        keys.set(ch.key, i);
      }
      const indexes = config.channels.map((ch) => {
        const index = keys.get(ch.key);
        if (index === undefined || d.channels[index].unit !== ch.unit)
          throw new TypeError("NIRS channel/unit declaration does not match");
        for (const quality of ch.qualityKeys ?? [])
          if (!keys.has(quality))
            throw new TypeError("NIRS quality channel is missing");
        return index;
      });
      let descriptor: LslDescriptor;
      try {
        if (JSON.stringify(d).length > 1048576) throw new RangeError();
        descriptor = structuredClone(d) as LslDescriptor;
      } catch {
        throw new TypeError("Invalid NIRS descriptor metadata");
      }
      const snapshot = freeze(descriptor);
      await options.validateDescriptor?.(snapshot);
      states.set(connection, {
        descriptor: snapshot,
        source,
        indexes: Object.freeze(indexes),
      });
    },
    routes,
  });
}
