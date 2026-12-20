import {
  binaryFile,
  checkImportAbort,
  fileBytes,
  HealthImportError as E,
  importInteger,
  utf8Length,
  type BinaryFileSource,
} from "../../../files/binary.js";
import {
  emWaveMetadataKinds,
  emWaveBlobFields,
  emWaveInt32Fields,
  emWaveOpaqueFields,
  emWavePrimaryColumns,
} from "./schema.js";
import type {
  EmWaveSessionInput,
  EmWaveSessionReadOptions,
  EmWaveSessionMetadata,
  EmWaveSessionFile,
  EmWaveSessionBlock,
  EmWaveTracks,
  EmWaveBlobField,
  EmWaveRangeRequest,
  EmWavePrimaryMetadata,
  EmWaveOpaqueScalar,
  EmWaveSqlInteger,
} from "./types.js";
const low = -(1n << 63n),
  high = (1n << 63n) - 1n;
export function emWaveInteger(value: unknown): value is EmWaveSqlInteger {
  return typeof value === "bigint"
    ? value >= low && value <= high
    : typeof value === "number" &&
        Number.isSafeInteger(value) &&
        BigInt(value) >= low &&
        BigInt(value) <= high;
}
function plain(value: unknown): Record<string, unknown> {
  if (
    !value ||
    typeof value !== "object" ||
    ![null, Object.prototype].includes(Object.getPrototypeOf(value))
  )
    throw new E("input");
  const result = Object.getOwnPropertyDescriptors(value);
  if (
    Reflect.ownKeys(value).some(
      (k) =>
        typeof k !== "string" ||
        !("value" in result[k]) ||
        !result[k].enumerable,
    )
  )
    throw new E("input");
  return value as Record<string, unknown>;
}
export function emWaveSettings(input: EmWaveSessionReadOptions) {
  if (
    !input ||
    !input.expected ||
    !emWaveInteger(input.expected.testRecId) ||
    !emWaveInteger(input.expected.clientRecId) ||
    (input.expected.endian !== undefined &&
      input.expected.endian !== 0 &&
      input.expected.endian !== 1)
  )
    throw new E("input");
  return Object.freeze({
    ...input,
    expected: Object.freeze({ ...input.expected }),
    blockElements: importInteger(input.blockElements ?? 256, 1, 65536),
    maxSessionBytes: importInteger(
      input.maxSessionBytes ?? 64 * 1024 ** 2,
      1,
      8 * 1024 ** 3,
    ),
    maxMemoryBytes: importInteger(
      input.maxMemoryBytes ?? 64 * 1024 ** 2,
      1,
      256 * 1024 ** 2,
    ),
    maxBlockBytes: importInteger(
      input.maxBlockBytes ?? 1024 ** 2,
      1,
      16 * 1024 ** 2,
    ),
    maxMetadataBytes: importInteger(input.maxMetadataBytes ?? 32768, 1, 262144),
  });
}
/** References to be claimed by the common owner before return from a trusted opener;memory-only rows may replay with fresh owners. */
export function emWaveResources(input: EmWaveSessionInput): readonly object[] {
  const r = plain(input),
    row = plain(r.row),
    resources: object[] = [];
  for (const f of emWaveBlobFields) {
    const v = row[f];
    if (
      v &&
      typeof v === "object" &&
      !(v instanceof Uint8Array) &&
      !(typeof Blob !== "undefined" && v instanceof Blob)
    )
      resources.push(v);
  }
  if (resources.length && r.readBatch !== undefined) resources.push(input);
  return resources;
}
interface FieldState {
  readonly field: EmWaveBlobField;
  readonly width: 2 | 4 | null;
  readonly size: number;
  readonly source: BinaryFileSource;
  readonly external: boolean;
  offset: number;
}
/** Version9 native-record boundary only. Validates every column/length/pin before reading;native SQLite/JSON/XML formats are not guessed. */
export function openEmWaveSession(
  input: EmWaveSessionInput,
  options: EmWaveSessionReadOptions,
): EmWaveSessionFile {
  const o = emWaveSettings(options);
  checkImportAbort(o.signal);
  const receipt = plain(input),
    row = plain(receipt.row);
  if (
    Object.keys(receipt).some(
      (k) => !["databaseVersion", "row", "readBatch"].includes(k),
    )
  )
    throw new E("input");
  if (
    !emWaveInteger(receipt.databaseVersion) ||
    BigInt(receipt.databaseVersion) !== 9n
  )
    throw new E("unsupported");
  if (
    receipt.readBatch !== undefined &&
    typeof receipt.readBatch !== "function"
  )
    throw new E("input");
  if (
    Object.keys(row).length !== emWavePrimaryColumns.length ||
    emWavePrimaryColumns.some((k) => !Object.hasOwn(row, k))
  )
    throw new E("format");
  let textBytes = 0,
    totalBytes = 0,
    backingBytes = 0,
    snapshotBytes = 0,
    blockBytes = 0;
  const backings = new Set<ArrayBufferLike>(),
    native: Record<string, unknown> = {},
    fields: Record<string, unknown> = {},
    pending: {
      field: EmWaveBlobField;
      value: unknown;
      width: 2 | 4 | null;
      size: number;
    }[] = [];
  const text = (value: string) => {
    if (value.length > o.maxMetadataBytes - textBytes) throw new E("capacity");
    textBytes += utf8Length(value);
    if (textBytes > o.maxMetadataBytes) throw new E("capacity");
  };
  for (const [field, kind] of Object.entries(emWaveMetadataKinds)) {
    const v = row[field];
    if (v === null) {
      if (
        field === "TestRecID" ||
        field === "ClientRecID" ||
        field === "Endian"
      )
        throw new E("format");
    } else if (
      kind === "integer"
        ? !emWaveInteger(v)
        : kind === "real"
          ? typeof v !== "number" || !Number.isFinite(v)
          : typeof v !== "string"
    )
      throw new E("format");
    if (typeof v === "string") text(v);
    native[field] = v;
  }
  if (
    row.Endian !== 0 &&
    row.Endian !== 1 &&
    row.Endian !== 0n &&
    row.Endian !== 1n
  )
    throw new E("unsupported");
  const little = Number(row.Endian) === 1;
  if (
    BigInt(row.TestRecID as EmWaveSqlInteger) !==
      BigInt(o.expected.testRecId) ||
    BigInt(row.ClientRecID as EmWaveSqlInteger) !==
      BigInt(o.expected.clientRecId) ||
    (o.expected.endian !== undefined &&
      o.expected.endian !== Number(native.Endian))
  )
    throw new E("format");
  for (const field of emWaveBlobFields) {
    const value = row[field],
      opaque = (emWaveOpaqueFields as readonly string[]).includes(field),
      width = field === "Pulse" ? 2 : opaque ? null : 4;
    if (value === null) {
      fields[field] = null;
      continue;
    }
    if (opaque && ["string", "number", "bigint"].includes(typeof value)) {
      if (typeof value === "string") text(value);
      else if (
        typeof value === "bigint"
          ? !emWaveInteger(value)
          : typeof value !== "number" || !Number.isFinite(value)
      )
        throw new E("format");
      fields[field] = Object.freeze({ storage: "scalar", value });
      continue;
    }
    if (!value || typeof value !== "object") throw new E("format");
    const memory = value instanceof Uint8Array,
      size = memory ? value.byteLength : (value as BinaryFileSource).size;
    if (!Number.isSafeInteger(size) || size < 0) throw new E("format");
    if (width !== null && size % width !== 0) throw new E("format");
    totalBytes += size;
    if (totalBytes > o.maxSessionBytes) throw new E("capacity");
    const n = Math.min(size, o.blockElements * (width ?? 4));
    blockBytes += width === null ? n : 2 * n;
    if (blockBytes > o.maxBlockBytes) throw new E("capacity");
    if (memory) {
      if (
        typeof SharedArrayBuffer !== "undefined" &&
        value.buffer instanceof SharedArrayBuffer
      )
        throw new E("input");
      if (!backings.has(value.buffer)) {
        backings.add(value.buffer);
        backingBytes += value.buffer.byteLength;
      }
      snapshotBytes += size;
      if (backingBytes + snapshotBytes > o.maxMemoryBytes)
        throw new E("capacity");
    } else if (
      !(typeof Blob !== "undefined" && value instanceof Blob) &&
      typeof (value as BinaryFileSource).read !== "function"
    )
      throw new E("input");
    fields[field] = Object.freeze({
      storage: "blob",
      bytes: size,
      count: width === null ? null : size / width,
    });
    pending.push({ field, value, width, size });
  }
  const states: FieldState[] = pending.map((p) => {
    const memory = p.value instanceof Uint8Array,
      blob = typeof Blob !== "undefined" && p.value instanceof Blob;
    const source =
      memory || blob
        ? binaryFile(p.value as Uint8Array | Blob)
        : {
            size: p.size,
            read: (p.value as BinaryFileSource).read.bind(p.value),
          };
    return {
      field: p.field,
      width: p.width,
      size: p.size,
      source,
      external: !memory && !blob,
      offset: 0,
    };
  });
  const metadata = Object.freeze({
    databaseVersion: 9 as const,
    nativeVersion: receipt.databaseVersion,
    native: Object.freeze(native) as unknown as Readonly<EmWavePrimaryMetadata>,
    byteOrder: little ? ("little" as const) : ("big" as const),
    fields: Object.freeze(fields) as EmWaveSessionMetadata["fields"],
  });
  const batch = input.readBatch;
  let busy = false,
    done = false,
    failed = false;
  const exclusive = async <T>(work: () => Promise<T>): Promise<T> => {
    checkImportAbort(o.signal);
    if (busy) throw new E("input");
    if (failed) throw new E("format");
    busy = true;
    try {
      const value = await work();
      checkImportAbort(o.signal);
      return value;
    } catch (error) {
      failed = true;
      throw error instanceof E ? error : new E("format");
    } finally {
      busy = false;
    }
  };
  function own(
    bytes: unknown,
    length: number,
    allocations: Set<ArrayBufferLike>,
  ) {
    if (
      !(bytes instanceof Uint8Array) ||
      bytes.length !== length ||
      (typeof SharedArrayBuffer !== "undefined" &&
        bytes.buffer instanceof SharedArrayBuffer)
    )
      throw new E("truncated");
    allocations.add(bytes.buffer);
    let allocated = 0;
    for (const b of allocations) {
      allocated += b.byteLength;
      if (allocated > o.maxBlockBytes) throw new E("capacity");
    }
    return new Uint8Array(bytes);
  }
  return Object.freeze({
    metadata,
    readBytes: (field: EmWaveBlobField, offset: number, length: number) =>
      exclusive(async () => {
        const s = states.find((s) => s.field === field);
        if (!s) throw new E("unsupported");
        importInteger(offset, 0, s.size);
        importInteger(length, 0, Math.min(o.maxBlockBytes, s.size - offset));
        return own(
          await fileBytes(s.source, offset, length, o.signal),
          length,
          new Set(),
        );
      }),
    read: () =>
      exclusive(async () => {
        if (done) throw new E("input");
        const plan = states
          .filter((s) => s.offset < s.size)
          .map((s) => ({
            s,
            request: Object.freeze({
              field: s.field,
              offset: s.offset,
              length: Math.min(
                s.size - s.offset,
                o.blockElements * (s.width ?? 4),
              ),
            }),
          }));
        const values = new Map<EmWaveBlobField, Uint8Array>(),
          allocations = new Set<ArrayBufferLike>(),
          external = plan.filter((p) => p.s.external);
        if (batch && external.length) {
          const result = await batch(
            Object.freeze(external.map((p) => p.request)),
            o.signal,
          );
          checkImportAbort(o.signal);
          if (!Array.isArray(result) || result.length !== external.length)
            throw new E("format");
          for (let i = 0; i < result.length; i++)
            values.set(
              external[i].s.field,
              own(result[i], external[i].request.length, allocations),
            );
        }
        for (const { s, request } of plan)
          if (!values.has(s.field))
            values.set(
              s.field,
              own(
                await fileBytes(
                  s.source,
                  request.offset,
                  request.length,
                  o.signal,
                ),
                request.length,
                allocations,
              ),
            );
        const tracks: Record<string, unknown> = {};
        for (const field of emWaveBlobFields) {
          const meta = metadata.fields[field];
          if (meta === null) {
            tracks[field] = null;
            continue;
          }
          if (meta.storage === "scalar") {
            tracks[field] = Object.freeze({
              field,
              storage: "scalar",
              value: meta.value,
            });
            continue;
          }
          const s = states.find((s) => s.field === field)!,
            bytes = values.get(field) ?? new Uint8Array(0);
          if (s.width === null)
            tracks[field] = Object.freeze({
              field,
              storage: "blob",
              byteOffset: s.offset,
              totalBytes: s.size,
              bytes,
            });
          else {
            const count = bytes.length / s.width,
              decoded =
                s.width === 2 ? new Uint16Array(count) : new Int32Array(count),
              view = new DataView(
                bytes.buffer,
                bytes.byteOffset,
                bytes.byteLength,
              );
            for (let i = 0; i < count; i++)
              decoded[i] =
                s.width === 2
                  ? view.getUint16(i * 2, little)
                  : view.getInt32(i * 4, little);
            tracks[field] = Object.freeze({
              field,
              firstIndex: s.offset / s.width,
              totalCount: s.size / s.width,
              bytes,
              values: decoded,
            });
          }
        }
        for (const { s, request } of plan) s.offset += request.length;
        done = states.every((s) => s.offset === s.size);
        return Object.freeze({
          tracks: Object.freeze(tracks) as EmWaveTracks,
          done,
        });
      }),
  });
}
