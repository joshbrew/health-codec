import type { SourceIdentity } from "../core/index.js";
import { readXml } from "../files/xml.js";
import type { PullConnection } from "../api/pull.js";
import type {
  BridgeBatch,
  BridgeDescriptor,
  LslDescriptor,
  LslFloat32Batch,
  LslStringBatch,
  LslInt32Batch,
  LslDouble64Batch,
} from "./types.js";

/** Internal shared contract for explicit vendor publisher profiles, not a second LSL backend. */
export interface LslProfileConnection extends PullConnection {
  readonly source: SourceIdentity;
  readonly ready: Promise<{
    readonly descriptors: readonly BridgeDescriptor[];
  }>;
  read(): Promise<BridgeBatch | null>;
}
export type LslProfileCode =
  "ownership" | "format" | "capacity" | "sequence" | "metadata";
type Failure = (code: LslProfileCode) => Error;
function profileText(
  value: unknown,
  max: number,
  error: Failure,
): asserts value is string {
  if (
    typeof value !== "string" ||
    !value.length ||
    value.length > max ||
    /[\x00-\x1f\x7f]/.test(value)
  )
    throw error("metadata");
}
function frozen<T>(value: T): Readonly<T> {
  if (value && typeof value === "object") {
    for (const child of Object.values(value))
      if (child && typeof child === "object") frozen(child);
    Object.freeze(value);
  }
  return value;
}
/** Shared bounded source/XML envelope. Each vendor owns its required scalar/channel fields and their semantics.
 * Known scalars/containers are unique; channel fields stay grouped per row, so missing values cannot shift into another row.
 * Unknown extensions survive in original XML. No namespaces, attributes, DTD/schema execution or external entity/network access. */
export async function readLslProfile(
  input: LslDescriptor,
  expected: {
    readonly uid: string;
    readonly sourceId?: string;
    readonly descFields: readonly string[];
    readonly channelFields: readonly string[];
    readonly type?: string;
    readonly format?: "float32" | "double64" | "string" | "int32";
    /** When a publisher has no declared per-channel schema, validate these fields if present without inventing absent labels/units. */
    readonly optionalChannelFields?: readonly string[];
    /** Explicit irregular publisher. Regular profiles still require a positive nominal rate. */
    readonly irregular?: boolean;
    readonly channelNameField?: "label" | "name";
    /** Number of XML rows, when a publisher advertises additional non-transmitted rows. */
    readonly metadataRows?: number | "optional";
  },
  error: Failure,
): Promise<{
  readonly descriptor: Readonly<LslDescriptor>;
  readonly desc: Readonly<Record<string, string>>;
  readonly channels: readonly Readonly<Record<string, string>>[];
}> {
  if (
    !input ||
    input.kind !== "lsl" ||
    input.id !== expected.uid ||
    input.metadata?.uid !== expected.uid ||
    (expected.sourceId !== undefined &&
      input.metadata.sourceId !== expected.sourceId) ||
    input.metadata.format !== (expected.format ?? "float32") ||
    input.metadata.type !== (expected.type ?? "EEG") ||
    !Array.isArray(input.channels) ||
    !input.channels.length ||
    input.channels.length > 256 ||
    !Number.isFinite(input.sampleRateHz) ||
    (expected.irregular ? input.sampleRateHz !== 0 : input.sampleRateHz <= 0) ||
    input.sampleRateHz > 1e7
  )
    throw error("metadata");
  profileText(input.name, 4096, error);
  profileText(input.clockId, 1024, error);
  profileText(input.metadata.sourceId, 4096, error);
  if (
    !Number.isSafeInteger(input.metadata.libraryVersion) ||
    input.metadata.libraryVersion < 0 ||
    input.metadata.libraryVersion > 1000000
  )
    throw error("metadata");
  // A gateway's mutable readiness object cannot change UID/source/rate/rows during asynchronous XML parsing.
  input = {
    id: input.id,
    kind: "lsl",
    name: input.name,
    sampleRateHz: input.sampleRateHz,
    clockId: input.clockId,
    channels: Array.from(input.channels, (c) => {
      if (!c) throw error("metadata");
      return { key: c.key, label: c.label, unit: c.unit };
    }),
    metadata: {
      uid: input.metadata.uid,
      sourceId: input.metadata.sourceId,
      type: input.metadata.type,
      format: input.metadata.format,
      libraryVersion: input.metadata.libraryVersion,
      xml: input.metadata.xml,
    },
  };
  const xml = input.metadata.xml;
  if (typeof xml !== "string" || xml.length > 32768 || xml.includes("\0"))
    throw error("metadata");
  const base = [
      "name",
      "type",
      "channel_count",
      "nominal_srate",
      "channel_format",
      "source_id",
      "uid",
    ].map((f) => "info/" + f),
    rootPaths = new Set([
      ...base,
      ...expected.descFields.map((f) => "info/desc/" + f),
    ]),
    channelPath = "info/desc/channels/channel",
    rowFields = new Set([
      ...expected.channelFields,
      ...(expected.optionalChannelFields ?? []),
    ]),
    fields = new Map<string, string>(),
    rows: Map<string, string>[] = [],
    stack: string[] = [],
    containers = new Set(["info", "info/desc", "info/desc/channels"]),
    seen = new Set<string>();
  for (const path of rootPaths) {
    const parts = path.split("/");
    for (let n = 1; n < parts.length; n++)
      containers.add(parts.slice(0, n).join("/"));
  }
  let row: Map<string, string> | undefined;
  try {
    for await (const event of readXml(xml, {
      maxBytes: 65536,
      maxTokenChars: 32768,
      maxDepth: 16,
      maxAttributes: 8,
      maxEvents: 8192,
    })) {
      if (event.kind === "start") {
        const parent = stack.join("/");
        if (
          rootPaths.has(parent) ||
          (parent.startsWith(channelPath + "/") && rowFields.has(stack.at(-1)!))
        )
          throw error("metadata");
        if (event.namespaceURI || event.attributes.length)
          throw error("metadata");
        stack.push(event.localName);
        if (stack[0] !== "info") throw error("metadata");
        const path = stack.join("/");
        if (containers.has(path)) {
          if (seen.has(path)) throw error("metadata");
          seen.add(path);
        }
        if (path === channelPath) {
          if (rows.length >= 256) throw error("capacity");
          row = new Map();
          rows.push(row);
        } else if (rootPaths.has(path)) {
          if (fields.has(path)) throw error("metadata");
          fields.set(path, "");
        } else if (parent === channelPath && rowFields.has(event.localName)) {
          if (!row || row.has(event.localName)) throw error("metadata");
          row.set(event.localName, "");
        }
      } else if (event.kind === "text") {
        const path = stack.join("/");
        if (rootPaths.has(path))
          fields.set(path, fields.get(path)! + event.text);
        else if (
          stack.slice(0, -1).join("/") === channelPath &&
          rowFields.has(stack.at(-1)!)
        )
          row!.set(stack.at(-1)!, row!.get(stack.at(-1)!)! + event.text);
      } else if (event.kind === "end") {
        if (stack.join("/") === channelPath) row = undefined;
        stack.pop();
      }
    }
  } catch (cause) {
    throw error(
      cause instanceof Error && (cause as { code?: string }).code === "capacity"
        ? "capacity"
        : "metadata",
    );
  }
  const one = (path: string) => {
    const v = fields.get(path);
    if (v === undefined) throw error("metadata");
    return v;
  };
  if (
    one("info/uid") !== expected.uid ||
    one("info/source_id") !== input.metadata.sourceId ||
    one("info/name") !== input.name ||
    one("info/type") !== (expected.type ?? "EEG") ||
    one("info/channel_format") !== (expected.format ?? "float32") ||
    !/^\d+$/.test(one("info/channel_count")) ||
    Number(one("info/channel_count")) !== input.channels.length ||
    !/^[+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(
      one("info/nominal_srate").trim(),
    ) ||
    Number(one("info/nominal_srate")) !== input.sampleRateHz ||
    (expected.metadataRows === "optional"
      ? rows.length !== 0 && rows.length !== input.channels.length
      : rows.length !== (expected.metadataRows ?? input.channels.length))
  )
    throw error("metadata");
  for (const [i, c] of input.channels.entries()) {
    profileText(c?.key, 256, error);
    profileText(c.label, 1024, error);
    profileText(c.unit, 1024, error);
    if (
      c.key !== `channel:${i}` ||
      (expected.metadataRows !== 0 &&
        !(expected.metadataRows === "optional" && rows.length === 0) &&
        (!rows[i] ||
          expected.channelFields.some((f) => !rows[i].has(f)) ||
          ((rows[i].has(expected.channelNameField ?? "label") ||
            expected.channelFields.includes(
              expected.channelNameField ?? "label",
            )) &&
            rows[i].get(expected.channelNameField ?? "label") !== c.label) ||
          ((rows[i].has("unit") || expected.channelFields.includes("unit")) &&
            rows[i].get("unit") !== c.unit)))
    )
      throw error("metadata");
  }
  const descriptor: LslDescriptor = {
    id: input.id,
    kind: "lsl",
    name: input.name,
    sampleRateHz: input.sampleRateHz,
    clockId: input.clockId,
    channels: input.channels.map((c) => ({
      key: c.key,
      label: c.label,
      unit: c.unit,
    })),
    metadata: {
      uid: input.metadata.uid,
      sourceId: input.metadata.sourceId,
      type: input.metadata.type,
      format: input.metadata.format,
      libraryVersion: input.metadata.libraryVersion,
      xml,
    },
  };
  return frozen({
    descriptor,
    desc: Object.fromEntries(
      expected.descFields.map((f) => [f, one("info/desc/" + f)]),
    ),
    channels: rows.map((r) => Object.fromEntries(r)),
  });
}
const claimed = new WeakSet<object>();
/** Single-use ownership across all checked profiles. A borrowed inlet is rejected before the common lifecycle can close it. */
export function claimLslProfile(
  connection: LslProfileConnection,
  error: Failure,
): void {
  if (
    !connection ||
    typeof connection !== "object" ||
    connection.closed ||
    claimed.has(connection) ||
    typeof connection.read !== "function" ||
    typeof connection.close !== "function" ||
    !connection.ready ||
    typeof connection.ready.then !== "function"
  )
    throw error("ownership");
  claimed.add(connection);
}
interface LslSnapshotExpected {
  readonly source: Readonly<SourceIdentity>;
  readonly descriptor: Readonly<LslDescriptor>;
  readonly sequence?: number;
  readonly maxSamples: number;
  readonly maxValues: number;
  /** Buffers count their whole backing storage; string arrays count8bytes per slot plus2 per UTF16 code unit. */
  readonly maxRetainedBytes: number;
}
/** One canonical sample/clock/queue/source check and owned copy for profile adapters.
 * All native rows survive. Projected views share these owned arrays; receiver DSP is rejected rather than stripped. */
export function snapshotLslBatch(
  input: BridgeBatch,
  expected: LslSnapshotExpected & { readonly format: "double64" },
  error: Failure,
): LslDouble64Batch;
export function snapshotLslBatch(
  input: BridgeBatch,
  expected: LslSnapshotExpected & { readonly format: "int32" },
  error: Failure,
): LslInt32Batch;
export function snapshotLslBatch(
  input: BridgeBatch,
  expected: LslSnapshotExpected & { readonly format: "string" },
  error: Failure,
): LslStringBatch;
export function snapshotLslBatch(
  input: BridgeBatch,
  expected: LslSnapshotExpected & { readonly format?: "float32" },
  error: Failure,
): LslFloat32Batch;
export function snapshotLslBatch(
  input: BridgeBatch,
  expected: LslSnapshotExpected & {
    readonly format?: "float32" | "double64" | "string" | "int32";
  },
  error: Failure,
): LslFloat32Batch | LslDouble64Batch | LslStringBatch | LslInt32Batch {
  const b = input,
    d = expected.descriptor,
    string = expected.format === "string",
    integers = expected.format === "int32",
    doubles = expected.format === "double64";
  if (
    !b ||
    !b.source ||
    ["targetUserId", "connectionId", "deviceId", "transport"].some(
      (k) =>
        b.source[k as keyof SourceIdentity] !==
        expected.source[k as keyof SourceIdentity],
    )
  )
    throw error("ownership");
  if (
    d.metadata.format !== (expected.format ?? "float32") ||
    b.streamId !== d.id ||
    b.clockId !== d.clockId ||
    b.sampleRateHz !== d.sampleRateHz ||
    b.processing !== undefined ||
    !Array.isArray(b.channels) ||
    b.channels.length !== d.channels.length ||
    !(b.timestamps instanceof Float64Array) ||
    !(b.timestamps.buffer instanceof ArrayBuffer)
  )
    throw error("format");
  const count = b.timestamps.length;
  if (
    !Number.isSafeInteger(count) ||
    count < 1 ||
    count > expected.maxSamples ||
    count * b.channels.length > expected.maxValues
  )
    throw error("capacity");
  if (!Number.isSafeInteger(b.sequence) || b.sequence < 0)
    throw error("capacity");
  if (expected.sequence !== undefined && b.sequence <= expected.sequence)
    throw error("sequence");
  const buffers = new Set<ArrayBuffer>([b.timestamps.buffer]);
  let ownedBytes = b.timestamps.byteLength,
    stringBytes = 0;
  for (const t of b.timestamps) if (!Number.isFinite(t)) throw error("format");
  for (const [i, ch] of b.channels.entries()) {
    const e = d.channels[i];
    if (
      !ch ||
      ch.key !== e.key ||
      ch.label !== e.label ||
      ch.unit !== e.unit ||
      (string
        ? !Array.isArray(ch.values)
        : !(ch.values instanceof (integers ? Int32Array : doubles ? Float64Array : Float32Array)) ||
          !(ch.values.buffer instanceof ArrayBuffer)) ||
      ch.values.length !== count
    )
      throw error("format");
    if (string) {
      stringBytes += count * 8;
      for (const value of ch.values) {
        if (typeof value !== "string") throw error("format");
        stringBytes += value.length * 2;
        if (stringBytes > expected.maxRetainedBytes) throw error("capacity");
      }
    } else {
      buffers.add((ch.values as Float32Array).buffer as ArrayBuffer);
      ownedBytes += (ch.values as Float32Array).byteLength;
    }
  }
  let retained = stringBytes;
  for (const buffer of buffers) {
    retained += buffer.byteLength;
    if (retained > expected.maxRetainedBytes) throw error("capacity");
  }
  if (ownedBytes + stringBytes > expected.maxRetainedBytes)
    throw error("capacity");
  const n = b.native;
  if (
    !n ||
    !Number.isSafeInteger(n.capacitySamples) ||
    n.capacitySamples < 1 ||
    !Number.isSafeInteger(n.bufferedSamples) ||
    n.bufferedSamples < 0 ||
    typeof n.atCapacity !== "boolean" ||
    n.droppedSamples !== null
  )
    throw error("format");
  return {
    source: expected.source,
    streamId: b.streamId,
    sequence: b.sequence,
    sampleRateHz: b.sampleRateHz,
    clockId: b.clockId,
    timestamps: new Float64Array(b.timestamps),
    channels: b.channels.map((c) => ({
      key: c.key,
      label: c.label,
      unit: c.unit,
      values: string
        ? Object.freeze(Array.from(c.values as readonly string[]))
        : integers
          ? new Int32Array(c.values as Int32Array)
          : doubles
            ? new Float64Array(c.values as Float64Array)
          : new Float32Array(c.values as Float32Array),
    })),
    native: {
      bufferedSamples: n.bufferedSamples,
      capacitySamples: n.capacitySamples,
      atCapacity: n.atCapacity,
      droppedSamples: n.droppedSamples,
    },
  } as LslFloat32Batch | LslDouble64Batch | LslStringBatch | LslInt32Batch;
}
