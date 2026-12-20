import {
  RdaError,
  type RdaDecoderOptions,
  type RdaDecoder,
  type RdaMetadata,
  type RdaPacket,
  type RdaMarker,
  type RdaContinuity,
  type RdaFormat,
  type RdaData,
} from "./types.js";

const guid = [
  0x8e, 0x45, 0x58, 0x43, 0x96, 0xc9, 0x86, 0x4c, 0xaf, 0x4a, 0x98, 0xbb, 0xf6,
  0xc9, 0x14, 0x50,
];
export function rdaInteger(n: number, min: number, max: number): number {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new RdaError("input");
  return n;
}
/** Independent little-endian RDA parser, pinned to the vendor's public manual/header/client.
 * One 24-byte header and one checked-size message allocation. No unbounded concat/resync/output queue. */
export function createRdaDecoder(): RdaDecoder<"float32">;
export function createRdaDecoder<const F extends RdaFormat = "float32">(
  input: RdaDecoderOptions<F>,
): RdaDecoder<F>;
export function createRdaDecoder<const F extends RdaFormat = "float32">(
  input: RdaDecoderOptions<F> = {} as RdaDecoderOptions<F>,
): RdaDecoder<F> {
  const o = { ...input },
    maxBytes = rdaInteger(
      o.maxMessageBytes ?? 8 * 1024 ** 2,
      24,
      16 * 1024 ** 2,
    ),
    maxChannels = rdaInteger(o.maxChannels ?? 256, 1, 1024),
    maxPoints = rdaInteger(o.maxPoints ?? 65536, 1, 1048576),
    maxValues = rdaInteger(o.maxSampleValues ?? 1048576, 1, 4194304),
    maxMarkers = rdaInteger(o.maxMarkers ?? 4096, 0, 65536),
    maxString = rdaInteger(o.maxStringBytes ?? 4096, 0, 65536),
    maxFragments = rdaInteger(o.maxFragments ?? 4096, 1, 65536),
    maxRecords = rdaInteger(o.maxRecordsPerFeed ?? 256, 1, 4096),
    encoding = o.textEncoding ?? "ascii",
    format = (o.format ?? "float32") as F;
  if (!["float32", "int16"].includes(format)) throw new RdaError("input");
  if (!["ascii", "utf-8", "windows-1252"].includes(encoding))
    throw new RdaError("input");
  const textDecoder =
    encoding === "ascii"
      ? undefined
      : new TextDecoder(encoding, { fatal: true });
  const header = new Uint8Array(24);
  let frame: Uint8Array | undefined,
    filled = 0,
    target = 24,
    fragments = 0,
    completed = 0,
    epoch = 0,
    closed = false,
    feeding = false,
    meta: RdaMetadata | undefined,
    previous: number | undefined;
  function clear() {
    frame = undefined;
    filled = 0;
    target = 24;
    fragments = 0;
    meta = undefined;
    previous = undefined;
  }
  function close() {
    closed = true;
    clear();
  }
  const fault = (code: "format" | "capacity" | "unsupported"): never => {
    close();
    throw new RdaError(code);
  };
  function string(
    bytes: Uint8Array,
    start: number,
    end: number,
  ): { text?: string; next: number } {
    let stop = start;
    while (stop < end && bytes[stop] !== 0) {
      if (stop - start >= maxString) fault("capacity");
      stop++;
    }
    if (stop === end) fault("format");
    const value = bytes.subarray(start, stop);
    let text: string | undefined;
    if (encoding === "ascii") {
      if (value.every((v) => v < 128)) {
        text = "";
        for (const v of value) text += String.fromCharCode(v);
      }
    } else {
      try {
        text = textDecoder!.decode(value);
      } catch {
        /* Source bytes remain exact in raw. */
      }
    }
    return { text, next: stop + 1 };
  }
  function decode(raw: Uint8Array): RdaPacket<F> {
    const v = new DataView(raw.buffer, raw.byteOffset, raw.byteLength),
      type = v.getUint32(20, true);
    if (type === 1) {
      if (raw.length < 36) fault("format");
      const channels = v.getUint32(24, true),
        interval = v.getFloat64(28, true);
      if (channels < 1 || channels > maxChannels) fault("capacity");
      if (
        !Number.isFinite(interval) ||
        interval <= 0 ||
        !Number.isFinite(1e6 / interval) ||
        1e6 / interval === 0
      )
        fault("format");
      if (36 + channels * 9 > raw.length) fault("format");
      let at = 36 + 8 * channels;
      const labels = [];
      for (let i = 0; i < channels; i++) {
        const resolution = v.getFloat64(36 + i * 8, true);
        if (!Number.isFinite(resolution)) fault("format");
        const label = string(raw, at, raw.length);
        at = label.next;
        labels.push(
          Object.freeze({ name: label.text, resolutionMicrovolts: resolution }),
        );
      }
      if (at !== raw.length) fault("format");
      if (epoch >= Number.MAX_SAFE_INTEGER) fault("capacity");
      meta = Object.freeze({
        channelCount: channels,
        samplingIntervalUs: interval,
        nominalSampleRateHz: 1e6 / interval,
        textEncoding: encoding,
        channels: Object.freeze(labels),
      });
      previous = undefined;
      return {
        kind: "start",
        nativeType: 1,
        epoch: ++epoch,
        metadata: meta,
        raw,
      };
    }
    if (type === 4 || type === 2) {
      if (type !== (format === "int16" ? 2 : 4)) fault("unsupported");
      if (!meta || raw.length < 36) fault("format");
      const metadata = meta!;
      const block = v.getUint32(24, true),
        points = v.getUint32(28, true),
        count = v.getUint32(32, true),
        values = points * metadata.channelCount;
      if (
        points < 1 ||
        points > maxPoints ||
        values > maxValues ||
        count > maxMarkers
      )
        fault("capacity");
      const bytesPerValue = type === 2 ? 2 : 4;
      const end = 36 + values * bytesPerValue;
      if (end + count * 18 > raw.length) fault("format");
      // Validate variable records before allocating sample/projection arrays.
      let at = end;
      const markers: RdaMarker[] = [];
      for (let i = 0; i < count; i++) {
        if (at + 18 > raw.length) fault("format");
        const size = v.getUint32(at, true),
          position = v.getUint32(at + 4, true),
          duration = v.getUint32(at + 8, true),
          channel = v.getInt32(at + 12, true);
        if (
          size < 18 ||
          size > raw.length - at ||
          position >= points ||
          channel < -1 ||
          channel >= metadata.channelCount
        )
          fault("format");
        const typeText = string(raw, at + 16, at + size),
          description = string(raw, typeText.next, at + size);
        markers.push({
          size,
          position,
          points: duration,
          channel,
          type: typeText.text,
          description: description.text,
          raw: raw.subarray(at, at + size),
        });
        at += size;
      }
      if (at !== raw.length) fault("format");
      const samples =
        type === 2 ? new Int16Array(values) : new Float32Array(values);
      if (type === 2) {
        for (let i = 0; i < values; i++)
          samples[i] = v.getInt16(36 + 2 * i, true);
      } else {
        for (let i = 0; i < values; i++)
          samples[i] = v.getFloat32(36 + 4 * i, true);
      }
      const delta =
        previous === undefined ? undefined : (block - previous) >>> 0;
      const continuity: RdaContinuity =
        delta === undefined
          ? { kind: "first" }
          : delta === 1
            ? { kind: "contiguous" }
            : delta === 0
              ? { kind: "duplicate" }
              : delta < 0x80000000
                ? { kind: "gap", missingBlocks: delta - 1 }
                : { kind: "backward-or-reset" };
      previous = block;
      return {
        kind: "data",
        nativeType: type,
        format,
        epoch,
        metadata,
        blockNumber: block,
        points,
        samples,
        layout: "sample-major",
        scale: "native-resolution-steps",
        markers,
        continuity,
        raw,
      } as RdaData<F>;
    }
    if (type === 3) {
      if (raw.length !== 24) fault("format");
      meta = undefined;
      previous = undefined;
      return { kind: "stop", nativeType: 3, epoch, raw };
    }
    if (type === 5) {
      previous = undefined;
    } // State change can reset block counters; do not invent continuity.
    return { kind: "opaque", nativeType: type, raw };
  }
  return Object.freeze({
    format,
    feed(bytes: Uint8Array, emit: (packet: RdaPacket<F>) => boolean | void) {
      if (closed) throw new RdaError("closed");
      if (feeding) throw new RdaError("busy");
      if (
        !(bytes instanceof Uint8Array) ||
        !(bytes.buffer instanceof ArrayBuffer) ||
        !bytes.length ||
        typeof emit !== "function"
      )
        throw new RdaError("input");
      feeding = true;
      let offset = 0,
        records = 0,
        touched = false;
      try {
        while (offset < bytes.length) {
          if (!touched) {
            if (++fragments > maxFragments) fault("capacity");
            touched = true;
          }
          const n = Math.min(target - filled, bytes.length - offset);
          (frame ?? header).set(bytes.subarray(offset, offset + n), filled);
          filled += n;
          offset += n;
          if (filled !== target) continue;
          if (!frame) {
            if (guid.some((b, i) => header[i] !== b)) fault("format");
            const size = new DataView(header.buffer).getUint32(16, true);
            if (size < 24) fault("format");
            if (size > maxBytes) fault("capacity");
            frame = new Uint8Array(size);
            frame.set(header);
            target = size;
            if (filled < target) continue;
          }
          const raw = frame;
          frame = undefined;
          filled = 0;
          target = 24;
          fragments = 0;
          touched = false;
          const packet = decode(raw);
          completed++;
          records++;
          if (emit(packet) === false || closed) return offset;
          if (records >= maxRecords && offset < bytes.length) fault("capacity");
        }
        return offset;
      } catch (e) {
        close();
        throw e instanceof RdaError ? e : new RdaError("format");
      } finally {
        feeding = false;
      }
    },
    finish() {
      if (closed) throw new RdaError("closed");
      const partial = filled;
      close();
      if (partial) throw new RdaError("format");
    },
    close,
    stats: () => ({
      completedRecords: completed,
      pendingBytes: filled,
      allocatedBytes: frame?.length ?? 0,
      fragments,
      epoch,
      active: meta !== undefined,
      closed,
    }),
    metadata: () => meta,
  });
}
