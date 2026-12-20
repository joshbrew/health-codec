import {
  binaryFile,
  fileBytes,
  importInteger,
  checkImportAbort,
  HealthImportError,
  type BinaryFileSource,
} from "../../files/binary.js";
import { LocalDeviceError } from "../../api/callback.js";
import { prs1PayloadChecksum } from "./checksum.js";
import { prs1Selector } from "./selector.js";
import type {
  PhilipsPrs1Input,
  PhilipsPrs1Options,
  PhilipsPrs1Selector,
  PhilipsPrs1Header,
  PhilipsPrs1HeaderFor,
  PhilipsPrs1File,
  PhilipsPrs1Chunk,
  PhilipsPrs1HeaderPair,
  PhilipsPrs1IntervalSignal,
  PhilipsPrs1ChecksumAlgorithm,
} from "./types.js";
/** Independent PRS1 V2/V3 envelope reader. Setup reads/checks only the first header;each pull verifies one original body.
 * No resynchronization,DS2 decryption,body interpretation,clinical metric classification or automatic file/session merging.
 */
export async function openPhilipsPrs1<const S extends PhilipsPrs1Selector = {}>(
  input: PhilipsPrs1Input,
  inputOptions: PhilipsPrs1Options<S> = {},
): Promise<PhilipsPrs1File<S>> {
  const o = { ...inputOptions, expected: prs1Selector(inputOptions.expected) };
  const maxFile = importInteger(
      o.maxFileBytes ?? 8 * 1024 ** 3,
      0,
      Number.MAX_SAFE_INTEGER,
    ),
    maxChunks = importInteger(o.maxChunks ?? 100000, 1, 1000000),
    maxChunk = importInteger(o.maxChunkBytes ?? 65535, 18, 65535),
    maxHeader = importInteger(o.maxHeaderBytes ?? 2048, 16, 4096),
    maxSignals = importInteger(o.maxSignals ?? 32, 0, 255),
    maxEntries = importInteger(o.maxHeaderEntries ?? 128, 0, 255),
    consistency = o.consistency ?? "first-header";
  if (!["first-header", "per-chunk"].includes(consistency))
    throw new HealthImportError("input");
  checkImportAbort(o.signal);
  const size = input instanceof Uint8Array ? input.byteLength : input?.size;
  if (!Number.isSafeInteger(size) || size < 0)
    throw new HealthImportError("input");
  if (size > maxFile) throw new HealthImportError("capacity");
  const source =
    input instanceof Uint8Array ||
    (typeof Blob !== "undefined" && input instanceof Blob)
      ? binaryFile(input)
      : (input as BinaryFileSource);
  if (!source || typeof source.read !== "function")
    throw new HealthImportError("input");
  let bound: BinaryFileSource | undefined = {
    size,
    read: source.read.bind(source),
  };
  const range = async (at: number, n: number) => {
    if (!bound) throw new LocalDeviceError("closed");
    try {
      const b = await fileBytes(bound, at, n, o.signal);
      return b.constructor === Uint8Array ? b : new Uint8Array(b);
    } catch (error) {
      throw error instanceof HealthImportError ||
        error instanceof LocalDeviceError
        ? error
        : new LocalDeviceError("source-error");
    }
  };
  let closed = false,
    busy = false,
    offset = 0,
    index = 0;
  const check = () => {
    if (closed) throw new LocalDeviceError("closed");
    checkImportAbort(o.signal);
  };
  async function header(at: number): Promise<PhilipsPrs1HeaderFor<S>> {
    const base = await range(at, 15),
      view = new DataView(base.buffer, base.byteOffset, base.length),
      version = base[0],
      block = view.getUint16(1, true),
      type = base[3];
    if ((version !== 2 && version !== 3) || (type !== 0 && type !== 1))
      throw new HealthImportError("unsupported", at);
    if (block > maxChunk) throw new HealthImportError("capacity", at + 1);
    const crcBytes = version === 2 ? 2 : 4;
    if (block < 16 + crcBytes) throw new HealthImportError("format", at + 1);
    if (block > size - at) throw new HealthImportError("truncated", at);
    const pieces = [base];
    let length = 15;
    const take = async (n: number) => {
      if (length + n > maxHeader)
        throw new HealthImportError("capacity", at + length);
      if (length + n > block - crcBytes)
        throw new HealthImportError("format", at + length);
      if (n === 0) return new Uint8Array();
      const b = await range(at + length, n);
      length += n;
      pieces.push(b);
      return b;
    };
    let pairs: PhilipsPrs1HeaderPair[] | null = null,
      duplicates: number[] = [],
      interval: PhilipsPrs1Header["interval"] = null;
    if (type === 0 && version === 3) {
      const count = (await take(1))[0];
      if (count > maxEntries) throw new HealthImportError("capacity", at + 15);
      const bytes = await take(count * 2),
        seen = new Set<number>();
      pairs = [];
      for (let i = 0; i < count; i++) {
        const code = bytes[i * 2];
        if (seen.has(code) && !duplicates.includes(code)) duplicates.push(code);
        seen.add(code);
        pairs.push({
          code,
          size: bytes[i * 2 + 1],
          raw: bytes.slice(i * 2, i * 2 + 2),
        });
      }
    } else if (type === 1) {
      const fixed = await take(4),
        count = fixed[3];
      if (count > maxSignals) throw new HealthImportError("capacity", at + 18);
      const width = version === 2 ? 3 : 4,
        bytes = await take(count * width + 1),
        signals: PhilipsPrs1IntervalSignal[] = [];
      for (let i = 0; i < count; i++) {
        const p = i * width;
        signals.push({
          index: i,
          kind: bytes[p],
          samplesPerInterval: bytes[p + 1] | (bytes[p + 2] << 8),
          sampleBitsHint: version === 3 ? bytes[p + 3] : null,
          raw: bytes.slice(p, p + width),
        });
      }
      const intervals = fixed[0] | (fixed[1] << 8);
      interval = {
        count: intervals,
        seconds: fixed[2],
        nominalDurationSeconds: intervals * fixed[2],
        signals,
        trailingByte: bytes[bytes.length - 1],
      } as PhilipsPrs1Header["interval"];
    }
    const checksum = (await take(1))[0],
      raw = new Uint8Array(length);
    let p = 0,
      sum = 0;
    for (const b of pieces) {
      raw.set(b, p);
      p += b.length;
    }
    for (let i = 0; i < raw.length - 1; i++) sum = (sum + raw[i]) & 255;
    if (sum !== checksum)
      throw new HealthImportError("format", at + length - 1);
    const result = {
      blockBytes: block,
      headerBytes: length,
      fileVersion: version,
      headerType: type,
      family: base[4],
      familyVersion: base[5],
      extension: base[6],
      sessionId: view.getUint32(7, true),
      timestampSeconds: view.getUint32(11, true),
      checksum: {
        algorithm: "header-sum8",
        stored: checksum,
        calculated: sum,
        matched: true,
      },
      raw,
      layout:
        type === 0
          ? version === 2
            ? "normal-v2"
            : "normal-v3"
          : version === 2
            ? "interval-v2"
            : "interval-v3",
      headerBlock: pairs,
      duplicateHeaderCodes: duplicates,
      interval,
    } as unknown as PhilipsPrs1HeaderFor<S>;
    for (const [k, v] of Object.entries(o.expected))
      if (result[k as keyof PhilipsPrs1Selector] !== v)
        throw new HealthImportError("format", at);
    return result;
  }
  let pending = size ? await header(0) : null;
  const first = pending ? structuredClone(pending) : null;
  const tuple = (h: PhilipsPrs1Header) =>
    JSON.stringify([
      h.fileVersion,
      h.headerType,
      h.family,
      h.familyVersion,
      h.extension,
    ]);
  const baseline = first ? tuple(first) : null;
  return Object.freeze({
    get closed() {
      return closed;
    },
    metadata() {
      check();
      return structuredClone({
        kind: "philips-prs1-file" as const,
        bytes: size,
        firstHeader: first,
        expected: o.expected as S,
        consistency: consistency as "first-header" | "per-chunk",
        nextOffset: offset,
        verifiedChunks: index,
        done: offset === size,
      });
    },
    async read(): Promise<PhilipsPrs1Chunk<S> | null> {
      check();
      if (busy) throw new LocalDeviceError("busy");
      if (offset === size) return null;
      if (index >= maxChunks) {
        closed = true;
        pending = null;
        bound = undefined;
        throw new HealthImportError("capacity", offset);
      }
      busy = true;
      try {
        const h = pending ?? (await header(offset));
        pending = null;
        if (consistency === "first-header" && tuple(h) !== baseline)
          throw new HealthImportError("format", offset);
        const tail = await range(
            offset + h.headerBytes,
            h.blockBytes - h.headerBytes,
          ),
          raw = new Uint8Array(h.blockBytes);
        raw.set(h.raw);
        raw.set(tail, h.headerBytes);
        const crcBytes = h.fileVersion === 2 ? 2 : 4,
          end = h.blockBytes - crcBytes,
          body = raw.subarray(h.headerBytes, end),
          crc = raw.subarray(end),
          dv = new DataView(crc.buffer, crc.byteOffset, crc.length),
          stored =
            crcBytes === 2 ? dv.getUint16(0, true) : dv.getUint32(0, true),
          calculated = prs1PayloadChecksum(h.fileVersion, body);
        if (stored !== calculated)
          throw new HealthImportError("format", offset + end);
        check();
        const chunk: PhilipsPrs1Chunk<S> = {
          kind: "philips-prs1-chunk",
          index,
          offset,
          endOffset: offset + h.blockBytes,
          header: { ...h, raw: raw.subarray(0, h.headerBytes) },
          payload: body,
          integrity: {
            algorithm: (h.fileVersion === 2
              ? "crc16-kermit"
              : "crc32-mpeg2-zero-extended-bytes") as PhilipsPrs1ChecksumAlgorithm<S>,
            scope: "payload-only",
            stored,
            calculated,
            matched: true,
            raw: crc,
          },
          raw,
        };
        offset += h.blockBytes;
        index++;
        return chunk;
      } catch (error) {
        closed = true;
        pending = null;
        bound = undefined;
        throw error instanceof HealthImportError ||
          error instanceof LocalDeviceError
          ? error
          : new HealthImportError("format", offset);
      } finally {
        busy = false;
      }
    },
    close() {
      closed = true;
      pending = null;
      bound = undefined;
    },
  });
}
