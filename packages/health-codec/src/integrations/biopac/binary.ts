import type { SourceIdentity } from "../../core/index.js";
import {
  BiopacError,
  type BiopacChannel,
  type BiopacDataType,
} from "./types.js";
import { biopacInteger } from "./xmlrpc.js";

export interface BiopacBinaryChannel {
  readonly channel: BiopacChannel;
  readonly format: BiopacDataType;
  /** Positive integer schedule divisor; no rate/default is inferred from the channel number. */
  readonly divider: number;
  readonly label?: string;
  readonly unit?: string;
  /** Optional native short calibration; retained, never applied to raw values. */
  readonly scaling?: { readonly scale: number; readonly offset: number };
}
export interface BiopacBinaryLayout {
  /** Base frame Hz, or individual connection Hz for connection-samples. Not UTC. */
  readonly sampleRateHz: number;
  /** Explicit index interpretation. connection-samples requires exactly one channel with divider1. */
  readonly indexBasis: "base-frames" | "connection-samples";
  /** Exact source wire order. No automatic channel sorting or type/default inference. */
  readonly channels: readonly BiopacBinaryChannel[];
}
export interface BiopacBinarySegment {
  readonly layout: BiopacBinaryLayout;
  /** Source schedule indices; TCP indices are host-declared/counted, not loss-verifiable. */
  readonly frameIndices: Float64Array;
  readonly channels: readonly {
    readonly config: BiopacBinaryChannel;
    readonly sampleRateHz: number;
    readonly indices: Float64Array;
    readonly values: Int16Array | Float32Array | Float64Array;
  }[];
  /** Owned exact complete frame bytes; unscaled values preserve native IEEE754 nonfinite values. */
  readonly raw: Uint8Array;
  readonly nextIndex: number;
}
export type BiopacBinaryContinuity =
  | { readonly kind: "tcp-counted"; readonly sourceLoss: "not-observable" }
  | {
      readonly kind:
        | "first"
        | "contiguous"
        | "forward-gap"
        | "backward-duplicate-wrap-or-reset";
      readonly observedIndex: number;
      readonly expectedIndex?: number;
    };
export interface BiopacBinaryPacket {
  readonly transport: "tcp" | "udp";
  readonly continuity: BiopacBinaryContinuity;
  readonly segments: readonly BiopacBinarySegment[];
  /** Complete datagram including padding for UDP; exact complete frame bytes for a TCP segment. */
  readonly raw: Uint8Array;
  readonly udp?: {
    readonly startIndex: number;
    readonly dataBytes: number;
    readonly nextIndex: number;
  };
}
export interface BiopacBinaryReading {
  readonly source: Readonly<SourceIdentity>;
  readonly streamId: string;
  readonly packet: BiopacBinaryPacket;
}
export interface BiopacBinaryConnection {
  readonly closed: boolean;
  read(): Promise<BiopacBinaryReading | null>;
  close(): unknown;
}
export interface BiopacTcpDecoder {
  readonly layout: BiopacBinaryLayout;
  /** Copies consumed bytes synchronously. false yields at a complete output segment; retain the unconsumed input suffix. */
  feed(
    bytes: Uint8Array,
    emit: (segment: BiopacBinarySegment) => boolean | void,
  ): number;
  /** Native TCP EOF. Rejects an incomplete final sample frame. No acquisition/output command. */
  finish(): void;
  close(): void;
  stats(): Readonly<{
    closed: boolean;
    pendingBytes: number;
    nextIndex: number;
    frames: number;
    workspaceBytes: number;
  }>;
}
const key = (c: BiopacChannel) => `${c.type}:${c.index}`;
export function validateBiopacBinaryLayout(
  input: BiopacBinaryLayout,
): BiopacBinaryLayout {
  if (
    !input ||
    !Number.isFinite(input.sampleRateHz) ||
    input.sampleRateHz <= 0 ||
    input.sampleRateHz > 1e9 ||
    !["base-frames", "connection-samples"].includes(input.indexBasis) ||
    !Array.isArray(input.channels) ||
    !input.channels.length ||
    input.channels.length > 256
  )
    throw new BiopacError("input");
  const seen = new Set<string>();
  const channels = input.channels.map((c) => {
    if (
      !c ||
      !c.channel ||
      !["analog", "digital", "calc"].includes(c.channel.type) ||
      !c.format ||
      !["short", "float", "double"].includes(c.format.type) ||
      !["little", "big"].includes(c.format.endian)
    )
      throw new BiopacError("input");
    biopacInteger(c.channel.index, 0, 2147483647);
    biopacInteger(c.divider, 1, 2147483647);
    if (seen.has(key(c.channel))) throw new BiopacError("input");
    seen.add(key(c.channel));
    for (const s of [c.label, c.unit])
      if (
        s !== undefined &&
        (typeof s !== "string" ||
          !s.length ||
          s.length > 256 ||
          /[\x00-\x1f]/.test(s))
      )
        throw new BiopacError("input");
    if (
      c.scaling &&
      (!Number.isFinite(c.scaling.scale) ||
        !Number.isFinite(c.scaling.offset) ||
        c.format.type !== "short")
    )
      throw new BiopacError("input");
    return Object.freeze({
      channel: Object.freeze({ type: c.channel.type, index: c.channel.index }),
      format: Object.freeze({ type: c.format.type, endian: c.format.endian }),
      divider: c.divider,
      ...(c.label === undefined ? {} : { label: c.label }),
      ...(c.unit === undefined ? {} : { unit: c.unit }),
      ...(c.scaling
        ? {
            scaling: Object.freeze({
              scale: c.scaling.scale,
              offset: c.scaling.offset,
            }),
          }
        : {}),
    });
  });
  if (
    input.indexBasis === "connection-samples" &&
    (channels.length !== 1 || channels[0].divider !== 1)
  )
    throw new BiopacError("input");
  return Object.freeze({
    sampleRateHz: input.sampleRateHz,
    indexBasis: input.indexBasis,
    channels: Object.freeze(channels),
  });
}
const width = (c: BiopacBinaryChannel) =>
  c.format.type === "short" ? 2 : c.format.type === "float" ? 4 : 8;
const arrayFor = (c: BiopacBinaryChannel, n: number) =>
  c.format.type === "short"
    ? new Int16Array(n)
    : c.format.type === "float"
      ? new Float32Array(n)
      : new Float64Array(n);
const index = (n: number) =>
  biopacInteger(n, 0, Number.MAX_SAFE_INTEGER - 2147483647);
/** Bounded headerless frame decoder. Explicit start index is required: TCP carries neither a sample counter nor a graph identity. */
export function createBiopacTcpDecoder(
  input: BiopacBinaryLayout,
  options: {
    readonly startIndex: number;
    readonly maxFramesPerSegment?: number;
    readonly maxBytesPerFeed?: number;
  },
): BiopacTcpDecoder {
  if (!options) throw new BiopacError("input");
  const layout = validateBiopacBinaryLayout(input),
    limit = biopacInteger(options.maxFramesPerSegment ?? 256, 1, 4096),
    maxFeed = biopacInteger(options.maxBytesPerFeed ?? 4194304, 1, 16777216);
  if (limit * layout.channels.length > 1048576)
    throw new BiopacError("capacity");
  let next = index(options.startIndex),
    pending = 0,
    closed = false,
    feeding = false,
    total = 0;
  let carry = new Uint8Array(layout.channels.reduce((a, c) => a + width(c), 0)),
    indices = new Float64Array(limit),
    values = layout.channels.map((c) => arrayFor(c, limit)),
    channelIndices = layout.channels.map(() => new Float64Array(limit)),
    counts = layout.channels.map(() => 0),
    ids = new Uint16Array(layout.channels.length);
  const widths = layout.channels.map(width);
  let activeCount = 0,
    size = 0;
  const active = (at: number) => {
    activeCount = 0;
    size = 0;
    for (let i = 0; i < layout.channels.length; i++)
      if (at % layout.channels[i].divider === 0) {
        ids[activeCount++] = i;
        size += widths[i];
      }
  };
  const following = (at: number) => {
    let n = Infinity;
    for (const c of layout.channels)
      n = Math.min(n, (Math.floor(at / c.divider) + 1) * c.divider);
    return index(n);
  };
  // A nonzero host pin may fall on a base frame with no bytes;advance to the first actual wire frame.
  active(next);
  if (!activeCount)
    next = index(
      Math.min(
        ...layout.channels.map((c) => Math.ceil(next / c.divider) * c.divider),
      ),
    );
  const close = () => {
    closed = true;
    pending = 0;
    carry = new Uint8Array();
    indices = new Float64Array();
    values = [];
    channelIndices = [];
    counts = [];
    ids = new Uint16Array();
  };
  const feed: BiopacTcpDecoder["feed"] = (bytes, emit) => {
    if (closed) throw new BiopacError("closed");
    if (feeding) throw new BiopacError("busy");
    if (
      !(bytes instanceof Uint8Array) ||
      !(bytes.buffer instanceof ArrayBuffer) ||
      typeof emit !== "function"
    )
      throw new BiopacError("input");
    if (bytes.length > maxFeed) throw new BiopacError("capacity");
    if (!bytes.length) return 0;
    feeding = true;
    let offset = 0,
      count = 0,
      rawLength = 0;
    let parts: Uint8Array[] = [];
    const inputView = new DataView(
      bytes.buffer,
      bytes.byteOffset,
      bytes.byteLength,
    );
    const flush = () => {
      if (!count) return true;
      const raw = new Uint8Array(rawLength);
      let p = 0;
      for (const b of parts) {
        raw.set(b, p);
        p += b.length;
      }
      const segment: BiopacBinarySegment = {
        layout,
        frameIndices: indices.slice(0, count),
        channels: layout.channels.map((config, i) => ({
          config,
          sampleRateHz: layout.sampleRateHz / config.divider,
          indices: channelIndices[i].slice(0, counts[i]),
          values: values[i].slice(0, counts[i]),
        })),
        raw,
        nextIndex: next,
      };
      count = 0;
      rawLength = 0;
      parts = [];
      counts.fill(0);
      return emit(segment) !== false && !closed;
    };
    try {
      while (offset < bytes.length) {
        active(next);
        let frame: Uint8Array,
          view: DataView = inputView,
          at = offset;
        if (pending || bytes.length - offset < size) {
          const take = Math.min(size - pending, bytes.length - offset);
          carry.set(bytes.subarray(offset, offset + take), pending);
          pending += take;
          offset += take;
          if (pending < size) break;
          frame = carry.slice(0, size);
          pending = 0;
          view = new DataView(frame.buffer);
          at = 0;
        } else {
          frame = bytes.subarray(offset, offset + size);
          offset += size;
        }
        indices[count++] = next;
        for (let a = 0; a < activeCount; a++) {
          const i = ids[a],
            c = layout.channels[i],
            n = counts[i]++,
            little = c.format.endian === "little";
          values[i][n] =
            c.format.type === "short"
              ? view.getInt16(at, little)
              : c.format.type === "float"
                ? view.getFloat32(at, little)
                : view.getFloat64(at, little);
          channelIndices[i][n] = next;
          at += widths[i];
        }
        parts.push(frame);
        rawLength += size;
        total++;
        next = following(next);
        if (count === limit && !flush()) return offset;
      }
      flush();
      return offset;
    } catch (e) {
      close();
      throw e;
    } finally {
      feeding = false;
    }
  };
  return Object.freeze({
    layout,
    feed,
    finish() {
      if (closed) throw new BiopacError("closed");
      const incomplete = pending > 0;
      close();
      if (incomplete) throw new BiopacError("format");
    },
    close,
    stats: () =>
      Object.freeze({
        closed,
        pendingBytes: pending,
        nextIndex: next,
        frames: total,
        workspaceBytes:
          carry.byteLength +
          indices.byteLength +
          ids.byteLength +
          values.reduce((n, v) => n + v.byteLength, 0) +
          channelIndices.reduce((n, v) => n + v.byteLength, 0),
      }),
  });
}
/** One exact fixed-size datagram. Padding is preserved but never decoded as samples. No reordering,wrap/reset inference or retransmit. */
export function decodeBiopacDatagram(
  bytes: Uint8Array,
  input: BiopacBinaryLayout,
  options: {
    readonly packetBytes: number;
    readonly expectedIndex?: number;
    readonly maxFramesPerSegment?: number;
  },
): BiopacBinaryPacket {
  const packetBytes = biopacInteger(options.packetBytes, 8, 65507);
  if (!(bytes instanceof Uint8Array) || !(bytes.buffer instanceof ArrayBuffer))
    throw new BiopacError("input");
  if (bytes.length !== packetBytes) throw new BiopacError("format");
  const raw = new Uint8Array(bytes),
    view = new DataView(raw.buffer),
    startIndex = view.getUint32(0, false),
    dataBytes = view.getUint32(4, false);
  if (dataBytes > raw.length - 8) throw new BiopacError("format");
  const expected =
      options.expectedIndex === undefined
        ? undefined
        : index(options.expectedIndex),
    decoder = createBiopacTcpDecoder(input, {
      startIndex,
      maxFramesPerSegment: options.maxFramesPerSegment,
      maxBytesPerFeed: 65507,
    }),
    segments: BiopacBinarySegment[] = [];
  // Header must name an actual frame,not an empty point in a variable-rate schedule.
  if (dataBytes && decoder.stats().nextIndex !== startIndex)
    throw new BiopacError("format");
  decoder.feed(raw.subarray(8, 8 + dataBytes), (s) => {
    segments.push(s);
  });
  const nextIndex = dataBytes ? decoder.stats().nextIndex : startIndex;
  decoder.finish();
  const continuity: BiopacBinaryContinuity = {
    kind:
      expected === undefined
        ? "first"
        : startIndex === expected
          ? "contiguous"
          : startIndex > expected
            ? "forward-gap"
            : "backward-duplicate-wrap-or-reset",
    observedIndex: startIndex,
    ...(expected === undefined ? {} : { expectedIndex: expected }),
  };
  return {
    transport: "udp",
    raw,
    segments,
    continuity,
    udp: { startIndex, dataBytes, nextIndex },
  };
}
