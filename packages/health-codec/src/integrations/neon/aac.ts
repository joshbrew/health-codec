import { createSource, type SourceIdentity } from "../../core/index.js";
import { healthReading } from "../../api/index.js";
import type { HealthPayload } from "../../api/types.js";
import { decodeNeonRtp, neonInteger } from "./codec.js";
import {
  NeonError,
  type NeonReading,
  type NeonStreamDescriptor,
} from "./models.js";
import {
  parseNeonAacConfiguration,
  type NeonAacConfiguration,
} from "./aac-config.js";

export interface NeonAacSequence {
  readonly status: "first" | "next" | "gap" | "duplicate" | "reordered";
  readonly missing: number;
}
export interface NeonAacUnit {
  /** Complete raw AAC frame,without AU-header/ADTS. Not decoded PCM or validated entropy data. */
  readonly bytes: Uint8Array;
  readonly size: number;
  /** Native first AU-index or subsequent AU-index-delta;both are zero in the supported non-interleaved subset. */
  readonly header: Readonly<{
    index: number | undefined;
    indexDelta: number | undefined;
  }>;
  /** Explicit offset from the first contributing packet's native RTP/UTC evidence. */
  readonly offsetTicks: number;
  /** Projected RTP timestamp after offsetTicks,modulo2^32. Not a new measured UTC timestamp. */
  readonly rtpTimestamp: number;
  readonly durationTicks: 960 | 1024;
}
export type NeonAacDiscardReason =
  | "sequence-gap"
  | "timestamp-changed"
  | "fragment-interrupted"
  | "fragment-expired"
  | "orphan-fragment"
  | "incomplete-fragment"
  | "duplicate"
  | "reordered"
  | "end-of-input";
interface AudioBase {
  readonly sensor: "audio";
  readonly ssrc: number;
  /** Native first contributing reading's timestamp,also the first AU's RTP time. */
  readonly rtpTimestamp: number;
  readonly timestampUnixNs: bigint | undefined;
  readonly sequence: NeonAacSequence;
}
export type NeonAacOutput = AudioBase &
  (
    | {
        readonly kind: "access-units";
        readonly packetization: "complete" | "fragmented";
        readonly configuration: NeonAacConfiguration;
        readonly units: readonly NeonAacUnit[];
      }
    | { readonly kind: "discard"; readonly reason: NeonAacDiscardReason }
  );
export interface NeonAacRaw {
  readonly source: Readonly<SourceIdentity>;
  readonly descriptor: NeonStreamDescriptor;
  readonly readings: readonly NeonReading<"audio">[];
}
export type NeonAacResult = HealthPayload<NeonAacOutput, NeonAacRaw>;
export interface NeonAacOptions {
  readonly source: SourceIdentity;
  readonly descriptor: NeonStreamDescriptor;
  readonly expectedSsrc?: number;
  /** Default8191,max8191 per AU per RFC3640 AAC-hbr13-bit size. */ readonly maxAccessUnitBytes?: number;
  /** Default128,max4095 complete AUs per RTP packet. */ readonly maxAggregationUnits?: number;
  /** Default1MiB,max8MiB complete retained RTP bytes for a fragmented AU. */ readonly maxRetainedBytes?: number;
  /** Default1024,max65536 fragments per AU. */ readonly maxFragments?: number;
  /** Default2s,max120s whole fragmented-AU age;no background timer. */ readonly maxFragmentAgeMs?: number;
  /** Monotonic host age clock only;never substitutes for source time. */ readonly clock?: () => number;
}
export interface NeonAacStats {
  readonly receivedPackets: number;
  readonly emittedAccessUnits: number;
  readonly discardedFragments: number;
  readonly missingSequenceNumbers: number;
  readonly duplicatePackets: number;
  readonly reorderedPackets: number;
  readonly pendingPackets: number;
  readonly pendingBytes: number;
  readonly pendingAccessUnitBytes: number;
}
export interface NeonAacDepacketizer {
  readonly closed: boolean;
  /** Snapshot one original audio reading. Pending fragments return[];structural/ownership/budget errors are terminal. */
  push(reading: NeonReading<"audio">): readonly NeonAacResult[];
  expire(): readonly NeonAacResult[];
  /** Reports any unfinished AU and closes. Does not flush a native decoder or synthesize silence. */
  finish(): readonly NeonAacResult[];
  /** Releases only codec state;does not stop microphone,recording or source connection. */ close(): void;
  stats(): NeonAacStats;
}
/** Independent bounded non-interleaved RFC3640 AAC-hbr AAC-LC AU extraction/reassembly.
 * Entire declared size plus final marker and consecutive same-timestamp fragments are required.
 * No reorder/retransmission queue,partial frame,PCM decode,resampling,playback or timestamp substitution.
 */
export function createNeonAacDepacketizer(
  options: NeonAacOptions,
): NeonAacDepacketizer {
  let source: Readonly<SourceIdentity>;
  try {
    source = createSource(options.source);
  } catch {
    throw new NeonError("input");
  }
  const descriptor = Object.freeze({ ...options.descriptor }),
    configuration = parseNeonAacConfiguration(descriptor),
    maxAu = neonInteger(options.maxAccessUnitBytes ?? 8191, 1, 8191),
    maxUnits = neonInteger(options.maxAggregationUnits ?? 128, 1, 4095),
    maxRaw = neonInteger(
      options.maxRetainedBytes ?? 1024 ** 2,
      12,
      8 * 1024 ** 2,
    ),
    maxFragments = neonInteger(options.maxFragments ?? 1024, 1, 65536),
    maxAge = neonInteger(options.maxFragmentAgeMs ?? 2000, 1, 120000),
    clock = options.clock ?? (() => performance.now());
  if (typeof clock !== "function") throw new NeonError("input");
  let closed = false,
    ssrc = options.expectedSsrc,
    lastSequence: number | undefined,
    lastRaw: Uint8Array | undefined,
    lastNow: number | undefined,
    poisonedTimestamp: number | undefined,
    lastCompletedTimestamp: number | undefined;
  if (ssrc !== undefined) neonInteger(ssrc, 0, 0xffffffff);
  type Fragment = {
    timestamp: number;
    size: number;
    start: number;
    readings: NeonReading<"audio">[];
    bytes: number;
    payloadBytes: number;
    sequence: NeonAacSequence;
  };
  let fragment: Fragment | undefined;
  const counts = {
    receivedPackets: 0,
    emittedAccessUnits: 0,
    discardedFragments: 0,
    missingSequenceNumbers: 0,
    duplicatePackets: 0,
    reorderedPackets: 0,
  };
  const check = () => {
    if (closed) throw new NeonError("closed");
  };
  const now = () => {
    const time = clock();
    if (!Number.isFinite(time) || (lastNow !== undefined && time < lastNow))
      throw new NeonError("input");
    lastNow = time;
    return time;
  };
  function close() {
    closed = true;
    fragment = undefined;
    lastRaw = undefined;
    poisonedTimestamp = undefined;
  }
  function snapshot(reading: NeonReading<"audio">): NeonReading<"audio"> {
    if (
      !reading ||
      reading.sensor !== "audio" ||
      !reading.source ||
      (["targetUserId", "connectionId", "deviceId", "transport"] as const).some(
        (k) => reading.source[k] !== source[k],
      )
    )
      throw new NeonError("ownership");
    if (
      !reading.descriptor ||
      (
        [
          "sensor",
          "encoding",
          "clockRate",
          "payloadType",
          "fmtp",
          "sdp",
          "channels",
        ] as const
      ).some((k) => reading.descriptor[k] !== descriptor[k])
    )
      throw new NeonError("ownership");
    if (
      !Number.isFinite(reading.receivedTimeMs) ||
      (reading.timestampUnixNs !== undefined &&
        typeof reading.timestampUnixNs !== "bigint")
    )
      throw new NeonError("format");
    const packet = decodeNeonRtp(reading.packet.raw);
    if (packet.payloadType !== descriptor.payloadType)
      throw new NeonError("ownership");
    if (ssrc === undefined) ssrc = packet.ssrc;
    else if (ssrc !== packet.ssrc) throw new NeonError("ownership");
    return {
      ...reading,
      source,
      descriptor,
      packet,
      data: packet,
      anchor: reading.anchor ? Object.freeze({ ...reading.anchor }) : undefined,
    };
  }
  function result(
    readings: readonly NeonReading<"audio">[],
    sequence: NeonAacSequence,
    body:
      | { kind: "discard"; reason: NeonAacDiscardReason }
      | {
          kind: "access-units";
          packetization: "complete" | "fragmented";
          units: readonly NeonAacUnit[];
        },
  ): NeonAacResult {
    const first = readings[0];
    if (body.kind === "access-units")
      counts.emittedAccessUnits += body.units.length;
    return healthReading(
      {
        sensor: "audio",
        ssrc: first.packet.ssrc,
        rtpTimestamp: first.packet.timestamp,
        timestampUnixNs: first.timestampUnixNs,
        sequence,
        ...body,
        ...(body.kind === "access-units"
          ? {
              configuration: {
                ...configuration,
                description: new Uint8Array(configuration.description),
              },
            }
          : {}),
      } as NeonAacOutput,
      { source, descriptor, readings },
    );
  }
  function drop(reason: NeonAacDiscardReason) {
    if (!fragment) return;
    const old = fragment;
    fragment = undefined;
    poisonedTimestamp = old.timestamp;
    counts.discardedFragments++;
    return result(old.readings, old.sequence, { kind: "discard", reason });
  }
  function expireAt(time: number): NeonAacResult[] {
    return fragment && time - fragment.start >= maxAge
      ? [drop("fragment-expired")!]
      : [];
  }
  function unit(
    bytes: Uint8Array,
    index: number,
    timestamp: number,
  ): NeonAacUnit {
    return {
      bytes,
      size: bytes.length,
      header: Object.freeze({
        index: index === 0 ? 0 : undefined,
        indexDelta: index === 0 ? undefined : 0,
      }),
      offsetTicks: index * configuration.durationTicks,
      rtpTimestamp: (timestamp + index * configuration.durationTicks) >>> 0,
      durationTicks: configuration.durationTicks,
    };
  }
  function completed(timestamp: number, count: number) {
    lastCompletedTimestamp =
      (timestamp + (count - 1) * configuration.durationTicks) >>> 0;
  }
  function push(input: NeonReading<"audio">): readonly NeonAacResult[] {
    check();
    try {
      const reading = snapshot(input),
        packet = reading.packet,
        payload = packet.payload,
        time = now(),
        events = expireAt(time);
      counts.receivedPackets++;
      const delta =
          lastSequence === undefined
            ? undefined
            : (packet.sequence - lastSequence + 65536) % 65536,
        sequence: NeonAacSequence = {
          status:
            delta === undefined
              ? "first"
              : delta === 0
                ? "duplicate"
                : delta >= 32768
                  ? "reordered"
                  : delta === 1
                    ? "next"
                    : "gap",
          missing:
            delta !== undefined && delta > 1 && delta < 32768 ? delta - 1 : 0,
        };
      if (sequence.status === "duplicate") {
        if (
          !lastRaw ||
          packet.raw.length !== lastRaw.length ||
          packet.raw.some((v, i) => v !== lastRaw![i])
        )
          throw new NeonError("format");
        counts.duplicatePackets++;
        return [
          ...events,
          result([reading], sequence, { kind: "discard", reason: "duplicate" }),
        ];
      }
      if (sequence.status === "reordered") {
        counts.reorderedPackets++;
        return [
          ...events,
          result([reading], sequence, { kind: "discard", reason: "reordered" }),
        ];
      }
      lastSequence = packet.sequence;
      lastRaw = new Uint8Array(packet.raw);
      counts.missingSequenceNumbers += sequence.missing;
      if (sequence.status === "gap") {
        const dropped = drop("sequence-gap");
        if (dropped) events.push(dropped);
      }
      if (fragment && fragment.timestamp !== packet.timestamp)
        events.push(drop("timestamp-changed")!);
      if (
        poisonedTimestamp !== undefined &&
        poisonedTimestamp !== packet.timestamp
      )
        poisonedTimestamp = undefined;
      if (payload.length < 5) throw new NeonError("format");
      const headerBits = payload[0] * 256 + payload[1];
      if (!headerBits || headerBits % 16) throw new NeonError("format");
      const count = headerBits / 16,
        bodyOffset = 2 + headerBits / 8;
      if (count > maxUnits) throw new NeonError("capacity");
      if (bodyOffset >= payload.length) throw new NeonError("format");
      const sizes: number[] = [];
      let total = 0;
      for (let i = 0; i < count; i++) {
        const header = payload[2 + i * 2] * 256 + payload[3 + i * 2],
          size = header >>> 3,
          index = header & 7;
        if (!size) throw new NeonError("format");
        if (size > maxAu) throw new NeonError("capacity");
        if (index !== 0)
          throw new NeonError(i === 0 ? "format" : "unsupported");
        sizes.push(size);
        total += size;
      }
      const body = payload.subarray(bodyOffset);
      if (total < body.length || (count > 1 && total !== body.length))
        throw new NeonError("format");
      if (poisonedTimestamp === packet.timestamp) {
        events.push(
          result([reading], sequence, {
            kind: "discard",
            reason: "orphan-fragment",
          }),
        );
        return events;
      }
      if (
        lastCompletedTimestamp !== undefined &&
        ((packet.timestamp - lastCompletedTimestamp) | 0) <= 0
      )
        throw new NeonError("unsupported");
      if (total === body.length) {
        if (!packet.marker) throw new NeonError("format");
        if (fragment) events.push(drop("fragment-interrupted")!);
        const units: NeonAacUnit[] = [];
        let offset = 0;
        for (let i = 0; i < count; i++) {
          units.push(
            unit(body.subarray(offset, offset + sizes[i]), i, packet.timestamp),
          );
          offset += sizes[i];
        }
        completed(packet.timestamp, count);
        events.push(
          result([reading], sequence, {
            kind: "access-units",
            packetization: "complete",
            units,
          }),
        );
        return events;
      }
      if (!fragment) {
        if (packet.marker) {
          poisonedTimestamp = packet.timestamp;
          events.push(
            result([reading], sequence, {
              kind: "discard",
              reason: "orphan-fragment",
            }),
          );
          return events;
        }
        fragment = {
          timestamp: packet.timestamp,
          size: total,
          start: time,
          readings: [],
          bytes: 0,
          payloadBytes: 0,
          sequence,
        };
      }
      if (fragment.size !== total) throw new NeonError("format");
      if (
        fragment.readings.length >= maxFragments ||
        fragment.bytes + packet.raw.length > maxRaw
      )
        throw new NeonError("capacity");
      fragment.readings.push(reading);
      fragment.bytes += packet.raw.length;
      fragment.payloadBytes += body.length;
      if (
        fragment.payloadBytes > fragment.size ||
        (!packet.marker && fragment.payloadBytes === fragment.size)
      )
        throw new NeonError("format");
      if (packet.marker) {
        if (fragment.payloadBytes !== fragment.size) {
          events.push(drop("incomplete-fragment")!);
          return events;
        }
        const current = fragment;
        fragment = undefined;
        const bytes = new Uint8Array(current.size);
        let offset = 0;
        for (const part of current.readings) {
          bytes.set(part.packet.payload.subarray(4), offset);
          offset += part.packet.payload.length - 4;
        }
        completed(packet.timestamp, 1);
        events.push(
          result(current.readings, current.sequence, {
            kind: "access-units",
            packetization: "fragmented",
            units: [unit(bytes, 0, current.timestamp)],
          }),
        );
      }
      return events;
    } catch (error) {
      close();
      throw error instanceof NeonError ? error : new NeonError("format");
    }
  }
  return Object.freeze({
    get closed() {
      return closed;
    },
    push,
    close,
    expire() {
      check();
      try {
        return expireAt(now());
      } catch (error) {
        close();
        throw error instanceof NeonError ? error : new NeonError("input");
      }
    },
    finish() {
      check();
      const pending = drop("end-of-input");
      close();
      return pending ? [pending] : [];
    },
    stats: () => ({
      ...counts,
      pendingPackets: fragment?.readings.length ?? 0,
      pendingBytes: fragment?.bytes ?? 0,
      pendingAccessUnitBytes: fragment?.payloadBytes ?? 0,
    }),
  });
}
