import { healthReading } from "../../api/index.js";
import type { HealthPayload } from "../../api/types.js";
import { decodeNeonRtp, neonInteger } from "./codec.js";
import { NeonError, type NeonReading } from "./models.js";
import {
  createNeonH264Depacketizer,
  parseNeonH264Configuration,
  type NeonH264Options,
  type NeonH264Raw,
  type NeonH264Result,
  type NeonH264Nal,
  type NeonH264Sensor,
  type NeonH264Stats,
  type NeonH264DiscardReason,
} from "./h264.js";
import {
  readNeonH264SequenceHeader,
  readNeonH264PictureHeader,
  readNeonH264SlicePictureId,
  readNeonH264SliceHeader,
  neonH264StartsNewPicture,
  type NeonH264SequenceHeader,
  type NeonH264PictureHeader,
  type NeonH264SliceHeader,
} from "./h264-headers.js";

export interface NeonH264AccessUnitOptions extends NeonH264Options {
  /** Default16MiB,max64MiB of NAL bytes plus unique retained RTP bytes per pending access unit. */
  readonly maxAccessUnitBytes?: number;
  /** Default1024,max4096 complete NALs per access unit,including non-VCL prefixes. */
  readonly maxAccessUnitNals?: number;
  /** Default8192,max65536 unique RTP readings per access unit. */
  readonly maxAccessUnitPackets?: number;
  /** Default2s,max120s whole access-unit age;explicit expire()/push() check,no timer. */
  readonly maxAccessUnitAgeMs?: number;
  /** Default64KiB,max1MiB private active parameter-set NAL cache;each SPS/PPS max8192 bytes. */
  readonly maxParameterSetBytes?: number;
}
export type NeonH264AccessUnitDiscardReason =
  | NeonH264DiscardReason
  | "access-unit-expired"
  | "waiting-for-idr"
  | "missing-parameter-set"
  | "incomplete-access-unit"
  | "no-picture";
export type NeonH264AccessUnitBoundary = {
  readonly kind: "next-picture" | "non-vcl" | "end-sequence" | "end-stream";
  readonly nalType: number;
};
interface AccessUnitBase {
  readonly sensor: NeonH264Sensor;
  readonly ssrc: number;
  /** First VCL reading for a picture;first affected reading for a discard. Never a receipt-time substitution. */
  readonly rtpTimestamp: number;
  readonly timestampUnixNs: bigint | undefined;
  readonly units: readonly NeonH264Nal[];
}
export type NeonH264AccessUnitOutput = AccessUnitBase &
  (
    | {
        readonly kind: "access-unit";
        readonly boundary: NeonH264AccessUnitBoundary;
        /** IDR syntax type only;not proof of valid macroblocks or a decoder-support claim. */
        readonly idr: boolean;
        readonly firstSlice: NeonH264SliceHeader;
        readonly lastSlice: NeonH264SliceHeader;
        readonly sequence: NeonH264SequenceHeader;
        readonly picture: NeonH264PictureHeader;
        /** Exact active SPS/PPS snapshots,separate from units. Nothing is injected into native media. */
        readonly parameterSets: Readonly<{
          sequence: Uint8Array;
          picture: Uint8Array;
        }>;
      }
    | {
        readonly kind: "discard";
        readonly reason: NeonH264AccessUnitDiscardReason;
      }
  );
export interface NeonH264AccessUnitRaw extends NeonH264Raw {
  /** Next-picture/non-VCL boundary evidence belongs to the following AU and is kept separately. */
  readonly boundaryReadings: readonly NeonReading<NeonH264Sensor>[];
}
export type NeonH264AccessUnitResult = HealthPayload<
  NeonH264AccessUnitOutput,
  NeonH264AccessUnitRaw
>;
export interface NeonH264AccessUnitStats {
  readonly transport: NeonH264Stats;
  readonly emittedAccessUnits: number;
  readonly discardedAccessUnits: number;
  readonly waitingForIdr: boolean;
  readonly pendingNals: number;
  readonly pendingPackets: number;
  readonly pendingBytes: number;
  readonly parameterSetBytes: number;
}
export interface NeonH264AccessUnitAssembler {
  readonly closed: boolean;
  /** Native RTP reading in;zero or more boundary-delimited AVC access units/discards out.
   * Same source/PT/SSRC/descriptor and transport checks as the NAL helper. Terminal faults close both layers.
   */
  push(
    reading: NeonReading<NeonH264Sensor>,
  ): readonly NeonH264AccessUnitResult[];
  expire(): readonly NeonH264AccessUnitResult[];
  /** A live stop is not proof of the last picture's end. Discard an unterminated AU;explicit EOS syntax may finish it. */
  finish(): readonly NeonH264AccessUnitResult[];
  close(): void;
  stats(): NeonH264AccessUnitStats;
}
type SetEntry<T> = { header: T; bytes: Uint8Array };
/** Independent ITU H2647.4.1.2.3/4 progressive AVC assembler. It never uses RTP marker/timestamp as a picture boundary.
 * Starts at an in-order IDR first slice;after observed loss,requires fresh in-band SPS/PPS and another IDR.
 * Syntax boundaries do not certify entropy/macroblock completeness;use an explicit decoder for pixels.
 */
export function createNeonH264AccessUnitAssembler(
  options: NeonH264AccessUnitOptions,
): NeonH264AccessUnitAssembler {
  const maxBytes = neonInteger(
      options.maxAccessUnitBytes ?? 16 * 1024 ** 2,
      64,
      64 * 1024 ** 2,
    ),
    maxNals = neonInteger(options.maxAccessUnitNals ?? 1024, 1, 4096),
    maxPackets = neonInteger(options.maxAccessUnitPackets ?? 8192, 1, 65536),
    maxAge = neonInteger(options.maxAccessUnitAgeMs ?? 2000, 1, 120000),
    maxSets = neonInteger(options.maxParameterSetBytes ?? 65536, 1, 1024 ** 2),
    clock = options.clock ?? (() => performance.now());
  if (typeof clock !== "function") throw new NeonError("input");
  let lastTime: number | undefined;
  function now() {
    const n = clock();
    if (!Number.isFinite(n) || (lastTime !== undefined && n < lastTime))
      throw new NeonError("input");
    lastTime = n;
    return n;
  }
  const transport = createNeonH264Depacketizer({ ...options, clock: now }),
    configuration = parseNeonH264Configuration(options.descriptor),
    sequences = new Map<number, SetEntry<NeonH264SequenceHeader>>(),
    pictures = new Map<number, SetEntry<NeonH264PictureHeader>>();
  let setBytes = 0,
    closed = false,
    waiting = true,
    emitted = 0,
    discarded = 0,
    units: NeonH264Nal[] = [],
    readings: NeonReading<NeonH264Sensor>[] = [],
    seen = new Set<NeonReading<NeonH264Sensor>>(),
    bytes = 0,
    started: number | undefined,
    first: NeonH264SliceHeader | undefined,
    last: NeonH264SliceHeader | undefined,
    firstReading: NeonReading<NeonH264Sensor> | undefined,
    activeSequence: SetEntry<NeonH264SequenceHeader> | undefined,
    activePicture: SetEntry<NeonH264PictureHeader> | undefined,
    sequenceEnded = false,
    streamEnded = false;
  function parameter(bytes: Uint8Array) {
    if (bytes.length > 8192) throw new NeonError("capacity");
    const type = bytes[0] & 31;
    if (type === 7) {
      const header = readNeonH264SequenceHeader(bytes),
        old = sequences.get(header.id);
      setBytes += bytes.length - (old?.bytes.length ?? 0);
      if (setBytes > maxSets) throw new NeonError("capacity");
      sequences.set(header.id, { header, bytes: new Uint8Array(bytes) });
    } else if (type === 8) {
      const header = readNeonH264PictureHeader(bytes),
        old = pictures.get(header.id);
      setBytes += bytes.length - (old?.bytes.length ?? 0);
      if (setBytes > maxSets) throw new NeonError("capacity");
      pictures.set(header.id, { header, bytes: new Uint8Array(bytes) });
    } else throw new NeonError("unsupported");
  }
  try {
    for (const bytes of configuration.parameterSets) parameter(bytes);
  } catch (e) {
    transport.close();
    throw e;
  }
  function clearPending() {
    units = [];
    readings = [];
    seen = new Set();
    bytes = 0;
    started = undefined;
    first = last = undefined;
    firstReading = undefined;
    activeSequence = undefined;
    activePicture = undefined;
    sequenceEnded = false;
  }
  function close() {
    closed = true;
    transport.close();
    clearPending();
    sequences.clear();
    pictures.clear();
    setBytes = 0;
  }
  function check() {
    if (closed) throw new NeonError("closed");
  }
  function snapshotReading(
    r: NeonReading<NeonH264Sensor>,
  ): NeonReading<NeonH264Sensor> {
    const packet = decodeNeonRtp(r.packet.raw);
    return {
      ...r,
      packet,
      data: packet,
      anchor: r.anchor ? Object.freeze({ ...r.anchor }) : undefined,
    };
  }
  function copyNal(n: NeonH264Nal): NeonH264Nal {
    return {
      type: n.type,
      referenceIdc: n.referenceIdc,
      bytes: new Uint8Array(n.bytes),
    };
  }
  function payload(
    reason: NeonH264AccessUnitDiscardReason | undefined,
    boundary?: NeonH264AccessUnitBoundary,
    boundaryReadings: readonly NeonReading<NeonH264Sensor>[] = [],
    extra?: NeonH264Result,
  ): NeonH264AccessUnitResult | undefined {
    const all = extra
      ? [...readings, ...extra.raw.readings.filter((r) => !seen.has(r))]
      : readings;
    if (!all.length) return;
    const r = reason ? all[0] : firstReading!,
      raw = {
        source: all[0].source,
        descriptor: all[0].descriptor,
        readings: all.map(snapshotReading),
        boundaryReadings: boundaryReadings.map(snapshotReading),
      },
      common = {
        sensor: r.sensor,
        ssrc: r.packet.ssrc,
        rtpTimestamp: r.packet.timestamp,
        timestampUnixNs: r.timestampUnixNs,
        units: units.map(copyNal),
      };
    if (reason) {
      discarded++;
      return healthReading({ ...common, kind: "discard", reason }, raw);
    }
    emitted++;
    return healthReading(
      {
        ...common,
        kind: "access-unit",
        boundary: boundary!,
        idr: first!.idr,
        firstSlice: first!,
        lastSlice: last!,
        sequence: activeSequence!.header,
        picture: activePicture!.header,
        parameterSets: {
          sequence: new Uint8Array(activeSequence!.bytes),
          picture: new Uint8Array(activePicture!.bytes),
        },
      },
      raw,
    );
  }
  function drop(
    reason: NeonH264AccessUnitDiscardReason,
    extra?: NeonH264Result,
  ) {
    const result = payload(reason, undefined, [], extra);
    clearPending();
    return result ? [result] : [];
  }
  function emit(
    boundary: NeonH264AccessUnitBoundary,
    evidence: readonly NeonReading<NeonH264Sensor>[] = [],
  ) {
    const result = first
      ? payload(undefined, boundary, evidence)
      : payload("no-picture");
    clearPending();
    return result ? [result] : [];
  }
  function invalidate() {
    waiting = true;
    sequences.clear();
    pictures.clear();
    setBytes = 0;
  }
  function expired(time: number) {
    if (started !== undefined && time - started >= maxAge) {
      const out = drop("access-unit-expired");
      invalidate();
      return out;
    }
    return [];
  }
  function append(unit: NeonH264Nal, event: NeonH264Result, time: number) {
    if (units.length >= maxNals) throw new NeonError("capacity");
    if (started === undefined) started = time;
    units.push(unit);
    bytes += unit.bytes.length;
    for (const r of event.raw.readings)
      if (!seen.has(r)) {
        if (readings.length >= maxPackets) throw new NeonError("capacity");
        seen.add(r);
        readings.push(r);
        bytes += r.packet.raw.length;
      }
    if (bytes > maxBytes) throw new NeonError("capacity");
  }
  function consume(
    event: NeonH264Result,
    time: number,
  ): NeonH264AccessUnitResult[] {
    const output: NeonH264AccessUnitResult[] = [];
    if (event.data.kind === "discard") {
      if (
        event.data.reason === "duplicate" ||
        event.data.reason === "reordered"
      ) {
        // Ignored transport copies never destroy a valid in-order pending picture.
        const r = event.raw.readings[0];
        output.push(
          healthReading(
            {
              kind: "discard",
              reason: event.data.reason,
              sensor: r.sensor,
              ssrc: r.packet.ssrc,
              rtpTimestamp: r.packet.timestamp,
              timestampUnixNs: r.timestampUnixNs,
              units: [],
            },
            {
              ...event.raw,
              readings: event.raw.readings.map(snapshotReading),
              boundaryReadings: [],
            },
          ),
        );
      } else {
        output.push(...drop(event.data.reason, event));
        invalidate();
      }
      return output;
    }
    if (event.data.sequence.status === "gap") {
      output.push(...drop("sequence-gap", event));
      invalidate();
    }
    for (const unit of event.data.units) {
      const type = unit.type;
      if (![1, 5, 6, 7, 8, 9, 10, 11, 12].includes(type))
        throw new NeonError("unsupported");
      if ([6, 9, 10, 11, 12].includes(type) && unit.referenceIdc !== 0)
        throw new NeonError("format");
      if (streamEnded) throw new NeonError("format");
      if (sequenceEnded && type !== 11) {
        output.push(...emit({ kind: "end-sequence", nalType: 10 }));
        waiting = true;
      }
      if ([6, 7, 8, 9].includes(type) && first)
        output.push(
          ...emit({ kind: "non-vcl", nalType: type }, event.raw.readings),
        );
      if (type === 7 || type === 8) parameter(unit.bytes);
      if (type === 9) {
        if (units.length) throw new NeonError("format");
        // AUD has only primary_pic_type and rbsp_trailing_bits.
        if (unit.bytes.length !== 2 || (unit.bytes[1] & 31) !== 16)
          throw new NeonError("format");
      }
      if (type === 1 || type === 5) {
        const p = pictures.get(readNeonH264SlicePictureId(unit.bytes)),
          s = p && sequences.get(p.header.sequenceId);
        if (!p || !s) {
          append(unit, event, time);
          output.push(...drop("missing-parameter-set"));
          waiting = true;
          continue;
        }
        const slice = readNeonH264SliceHeader(unit.bytes, p.header, s.header);
        if (last && neonH264StartsNewPicture(last, slice))
          output.push(
            ...emit(
              { kind: "next-picture", nalType: type },
              event.raw.readings,
            ),
          );
        if (!first) {
          if (slice.firstMacroblock !== 0) {
            append(unit, event, time);
            output.push(...drop("incomplete-access-unit"));
            waiting = true;
            continue;
          }
          if (waiting && !slice.idr) {
            append(unit, event, time);
            output.push(...drop("waiting-for-idr"));
            continue;
          }
          waiting = false;
          first = slice;
          activePicture = p;
          activeSequence = s;
          firstReading = event.raw.readings[0];
        } else {
          if (slice.firstMacroblock <= last!.firstMacroblock)
            throw new NeonError("unsupported"); // ASO/duplicate slices
          if (firstReading!.packet.timestamp !== event.data.rtpTimestamp)
            throw new NeonError("format");
        }
        last = slice;
      } else if ([10, 11, 12].includes(type) && !first)
        throw new NeonError("format");
      if (type === 10 || type === 11) {
        if (unit.bytes.length !== 2 || unit.bytes[1] !== 128)
          throw new NeonError("format");
      }
      append(unit, event, time);
      if (type === 10) {
        sequenceEnded = true;
        waiting = true;
      }
      if (type === 11) {
        output.push(...emit({ kind: "end-stream", nalType: 11 }));
        streamEnded = true;
        waiting = true;
      }
    }
    return output;
  }
  function guarded(operation: () => NeonH264AccessUnitResult[]) {
    check();
    try {
      return operation();
    } catch (e) {
      close();
      throw e instanceof NeonError ? e : new NeonError("format");
    }
  }
  return Object.freeze({
    get closed() {
      return closed;
    },
    close,
    push(reading: NeonReading<NeonH264Sensor>) {
      return guarded(() => {
        // Transport validates ownership before any results can escape this call.
        const events = transport.push(reading),
          time = now(),
          out = expired(time);
        for (const e of events) out.push(...consume(e, time));
        return out;
      });
    },
    expire() {
      return guarded(() => {
        const events = transport.expire(),
          time = now(),
          out = expired(time);
        for (const e of events) out.push(...consume(e, time));
        return out;
      });
    },
    finish() {
      return guarded(() => {
        const events = transport.finish(),
          time = now(),
          out = expired(time);
        for (const e of events) out.push(...consume(e, time));
        out.push(
          ...(sequenceEnded
            ? emit({ kind: "end-sequence", nalType: 10 })
            : drop(first ? "incomplete-access-unit" : "no-picture")),
        );
        close();
        return out;
      });
    },
    stats: () => ({
      transport: transport.stats(),
      emittedAccessUnits: emitted,
      discardedAccessUnits: discarded,
      waitingForIdr: waiting,
      pendingNals: units.length,
      pendingPackets: readings.length,
      pendingBytes: bytes,
      parameterSetBytes: setBytes,
    }),
  });
}
