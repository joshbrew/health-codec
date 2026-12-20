import {
  binaryFile,
  fileBytes,
  checkImportAbort,
  importInteger,
  HealthImportError as E,
  type BinaryFileSource,
} from "../../../files/binary.js";
import { readNeuroelectricsNedfHeader, NEDF_HEADER_BYTES } from "./header.js";
import type {
  NeuroelectricsNedfFile,
  NeuroelectricsNedfInput,
  NeuroelectricsNedfOptions,
  NeuroelectricsNedfBlock,
} from "./types.js";
/** Random-access,constant-history NEDF reader. Blob/custom sources remain lazy;memory sources are bounded before snapshotting. */
export async function openNeuroelectricsNedf(
  input: NeuroelectricsNedfInput,
  options: NeuroelectricsNedfOptions = {},
): Promise<NeuroelectricsNedfFile> {
  const o = { ...options },
    maxFile = importInteger(
      o.maxFileBytes ?? 268435456,
      NEDF_HEADER_BYTES,
      8 * 1024 ** 3,
    ),
    maxMemory = importInteger(
      o.maxMemoryBytes ?? 67108864,
      NEDF_HEADER_BYTES,
      268435456,
    ),
    maxBlock = importInteger(
      o.maxBlockBytes ?? 8388608,
      NEDF_HEADER_BYTES,
      67108864,
    ),
    batch = importInteger(o.batchSamples ?? 1000, 5, 65535);
  if (batch % 5) throw new E("input");
  checkImportAbort(o.signal);
  let source: BinaryFileSource;
  if (input instanceof Uint8Array) {
    if (
      !(input.buffer instanceof ArrayBuffer) ||
      input.buffer.byteLength > maxMemory ||
      input.length > maxFile
    )
      throw new E("capacity");
    source = binaryFile(input);
  } else if (typeof Blob !== "undefined" && input instanceof Blob) {
    if (input.size > maxFile) throw new E("capacity");
    source = binaryFile(input);
  } else {
    if (!input || typeof (input as BinaryFileSource).read !== "function")
      throw new E("input");
    source = input as BinaryFileSource;
  }
  const size = importInteger(source.size, 0, Number.MAX_SAFE_INTEGER);
  if (size < NEDF_HEADER_BYTES) throw new E("truncated");
  if (size > maxFile) throw new E("capacity");
  const read = async (
    offset: number,
    length: number,
    signal?: AbortSignal,
  ): Promise<Uint8Array> => {
    checkImportAbort(o.signal);
    checkImportAbort(signal);
    if (source.size !== size) throw new E("format", offset);
    let b;
    try {
      b = await fileBytes(source, offset, length, signal ?? o.signal);
    } catch (e) {
      throw e instanceof E ? e : new E("format", offset);
    }
    checkImportAbort(o.signal);
    checkImportAbort(signal);
    if (source.size !== size) throw new E("format", offset);
    if (b.buffer.byteLength > Math.max(NEDF_HEADER_BYTES, maxBlock))
      throw new E("capacity", offset);
    return new Uint8Array(b);
  };
  const headerBytes = await read(0, NEDF_HEADER_BYTES, o.signal),
    header = await readNeuroelectricsNedfHeader(headerBytes, {
      maxSamples: o.maxSamples,
      signal: o.signal,
    });
  if (header.expectedFileBytes !== size)
    throw new E(
      size < header.expectedFileBytes ? "truncated" : "format",
      NEDF_HEADER_BYTES,
    );
  const channels = header.eegChannels.length,
    rowBytes = channels * (header.hasStimulation ? 9 : 3) + 4;
  const counts = (n: number) => {
    const motion = header.hasAccelerometer ? Math.ceil(n / 5) : 0,
      raw = n * rowBytes + motion * 6,
      owned =
        n * (channels * (header.hasStimulation ? 12 : 4) + 4) + motion * 6;
    return { motion, raw, owned };
  };
  const maximum = counts(Math.min(batch, header.sampleCount));
  if (maximum.raw + maximum.owned > maxBlock) throw new E("capacity");
  return Object.freeze({
    header,
    headerBytes: () => headerBytes.slice(),
    async *blocks({
      signal,
    }: {
      readonly signal?: AbortSignal;
    } = {}): AsyncGenerator<NeuroelectricsNedfBlock> {
      signal =
        signal && o.signal && signal !== o.signal
          ? AbortSignal.any([signal, o.signal])
          : (signal ?? o.signal);
      let first = 0,
        offset = NEDF_HEADER_BYTES;
      while (first < header.sampleCount) {
        checkImportAbort(signal);
        checkImportAbort(o.signal);
        const n = Math.min(batch, header.sampleCount - first),
          { motion, raw, owned } = counts(n);
        if (raw + owned > maxBlock) throw new E("capacity", offset);
        const bytes = await read(offset, raw, signal),
          view = new DataView(bytes.buffer),
          eeg = header.eegChannels.map(() => new Int32Array(n)),
          stim = header.hasStimulation
            ? header.eegChannels.map(() => new Int32Array(n * 2))
            : undefined,
          acc = header.hasAccelerometer
            ? Array.from({ length: 3 }, () => new Int16Array(motion))
            : undefined,
          markers = new Uint32Array(n);
        let at = 0;
        const int24 = () => {
          const v = bytes[at] * 65536 + bytes[at + 1] * 256 + bytes[at + 2];
          at += 3;
          return v >= 8388608 ? v - 16777216 : v;
        };
        for (let i = 0; i < n; i++) {
          if (i && i % 4096 === 0) {
            await new Promise<void>((resolve) => setTimeout(resolve, 0));
            checkImportAbort(signal);
            checkImportAbort(o.signal);
          }
          if (acc && i % 5 === 0)
            for (const row of acc) {
              row[i / 5] = view.getInt16(at, false);
              at += 2;
            }
          for (const row of eeg) row[i] = int24();
          if (stim)
            for (let sub = 0; sub < 2; sub++)
              for (const row of stim) row[i * 2 + sub] = int24();
          markers[i] = view.getUint32(at, false);
          at += 4;
        }
        if (at !== raw) throw new E("format", offset);
        const block: NeuroelectricsNedfBlock = Object.freeze({
          firstSample: first,
          sampleCount: n,
          bytes,
          eeg: Object.freeze(
            eeg.map((values, i) =>
              Object.freeze({ ...header.eegChannels[i], values }),
            ),
          ),
          markers,
          ...(acc
            ? {
                accelerometer: Object.freeze({
                  firstEegSample: first,
                  stride: 5 as const,
                  sampleCount: motion,
                  sampleRateHz: 100 as const,
                  channels: Object.freeze(
                    acc.map((values, channelIndex) =>
                      Object.freeze({ channelIndex, values }),
                    ),
                  ),
                }),
              }
            : {}),
          ...(stim
            ? {
                stimulation: Object.freeze({
                  firstSample: first * 2,
                  sampleCount: n * 2,
                  sampleRateHz: 1000 as const,
                  channels: Object.freeze(
                    stim.map((values, i) =>
                      Object.freeze({ ...header.eegChannels[i], values }),
                    ),
                  ),
                }),
              }
            : {}),
        });
        offset += raw;
        first += n;
        yield block;
      }
      checkImportAbort(signal);
      checkImportAbort(o.signal);
      if (offset !== size || source.size !== size)
        throw new E("format", offset);
    },
  });
}
