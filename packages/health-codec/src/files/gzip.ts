import {
  binaryFile,
  fileBytes,
  HealthImportError,
  importInteger,
  checkImportAbort,
  type BinaryFileSource,
} from "./binary.js";
export interface GzipOptions {
  /** Default16MiB,hard128MiB,checked before reading compressed data. */
  readonly maxCompressedBytes?: number;
  /** Default64MiB,hard256MiB. Final ISIZE must fit before any output allocation. */
  readonly maxDecodedBytes?: number;
  /** Default1024,hard8192;declared and actual decoded/compressed ratio. */
  readonly maxExpansionRatio?: number;
}
export interface GzipMetadata {
  readonly kind: "gzip";
  readonly compressedBytes: number;
  readonly decodedBytes: number;
  /** Fixed original header/trailer bytes;full original wrapper stays in native container().raw. */
  readonly header: Uint8Array;
  readonly trailer: Uint8Array;
  readonly integrity: {
    readonly algorithm: "gzip-trailer-crc32-and-isize";
    readonly crc32: number;
    readonly size: number;
    readonly status: "matched";
  };
  /** Platform stream plus independently checked aggregate/final trailer. Not a general archive/member-boundary parser. */
  readonly memberLayout: "not-inferred";
}
let crcTable: Uint32Array | undefined;
function updateCrc(crc: number, bytes: Uint8Array) {
  const table = (crcTable ??= Uint32Array.from({ length: 256 }, (_, i) => {
    let c = i;
    for (let b = 0; b < 8; b++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  }));
  for (const b of bytes) crc = table[(crc ^ b) & 255] ^ (crc >>> 8);
  return crc >>> 0;
}
/** Internal bounded container preparation,called only inside the canonical EDF owned-file initialization.
 * Retains original compressed bytes,allocates one size-checked output and validates the aggregate final trailer.
 * Platform gzip handles DEFLATE/header validation;no copied inflater,native addon or SDK is shipped.
 */
export async function decodeGzip(
  input: Uint8Array | Blob | BinaryFileSource,
  options: GzipOptions = {},
  signal?: AbortSignal,
) {
  checkImportAbort(signal);
  const maxCompressed = importInteger(
      options.maxCompressedBytes ?? 16 * 1024 ** 2,
      18,
      128 * 1024 ** 2,
    ),
    maxDecoded = importInteger(
      options.maxDecodedBytes ?? 64 * 1024 ** 2,
      1,
      256 * 1024 ** 2,
    ),
    ratio = importInteger(options.maxExpansionRatio ?? 1024, 1, 8192);
  if (typeof DecompressionStream === "undefined")
    throw new HealthImportError("unsupported");
  const source =
    input instanceof Uint8Array ||
    (typeof Blob !== "undefined" && input instanceof Blob)
      ? binaryFile(input)
      : (input as BinaryFileSource);
  if (
    !source ||
    !Number.isSafeInteger(source.size) ||
    source.size < 18 ||
    typeof source.read !== "function"
  )
    throw new HealthImportError("format");
  if (source.size > maxCompressed) throw new HealthImportError("capacity");
  const supplied = await fileBytes(source, 0, source.size, signal);
  // Node Buffer/subclass slice() can alias a pooled source and carries a distinct wire identity.
  const raw =
    supplied.constructor === Uint8Array ? supplied : new Uint8Array(supplied);
  checkImportAbort(signal);
  if (
    raw[0] !== 0x1f ||
    raw[1] !== 0x8b ||
    raw[2] !== 8 ||
    (raw[3] & 0xe0) !== 0
  )
    throw new HealthImportError("format");
  const trailer = new DataView(raw.buffer, raw.byteOffset + raw.length - 8, 8),
    expectedCrc = trailer.getUint32(0, true),
    size = trailer.getUint32(4, true);
  if (size > maxDecoded || size > raw.length * ratio)
    throw new HealthImportError("capacity");
  let bytes: Uint8Array;
  try {
    bytes = new Uint8Array(size);
  } catch {
    throw new HealthImportError("capacity");
  }
  let decoder: DecompressionStream;
  try {
    decoder = new DecompressionStream("gzip");
  } catch {
    throw new HealthImportError("unsupported");
  }
  // Backpressure keeps one compressed chunk outstanding;no Blob or full compressed-input copy.
  let suppliedInput = false;
  const stream = new ReadableStream<BufferSource>({
    pull(controller) {
      if (suppliedInput) controller.close();
      else {
        suppliedInput = true;
        controller.enqueue(raw as Uint8Array<ArrayBuffer>);
      }
    },
  }).pipeThrough(decoder);
  const reader = stream.getReader();
  let offset = 0,
    crc = 0xffffffff;
  const abort = () => {
    void reader.cancel().catch(() => {});
  };
  signal?.addEventListener("abort", abort, { once: true });
  try {
    for (;;) {
      checkImportAbort(signal);
      const part = await reader.read();
      checkImportAbort(signal);
      if (part.done) break;
      if (offset + part.value.length > size)
        throw new HealthImportError("format");
      bytes.set(part.value, offset);
      offset += part.value.length;
      crc = updateCrc(crc, part.value);
    }
    crc = (crc ^ 0xffffffff) >>> 0;
    if (offset !== size || crc !== expectedCrc)
      throw new HealthImportError("format");
    const metadata: GzipMetadata = Object.freeze({
      kind: "gzip",
      compressedBytes: raw.length,
      decodedBytes: bytes.length,
      header: raw.slice(0, 10),
      trailer: raw.slice(-8),
      memberLayout: "not-inferred",
      integrity: Object.freeze({
        algorithm: "gzip-trailer-crc32-and-isize",
        crc32: crc,
        size,
        status: "matched",
      }),
    });
    return { metadata, raw, bytes };
  } catch (error) {
    throw error instanceof HealthImportError
      ? error
      : new HealthImportError("format");
  } finally {
    signal?.removeEventListener("abort", abort);
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}
