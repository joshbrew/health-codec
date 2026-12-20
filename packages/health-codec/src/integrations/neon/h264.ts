import { createSource, type SourceIdentity } from "../../core/index.js";
import { healthReading } from "../../api/index.js";
import type { HealthPayload } from "../../api/types.js";
import { decodeNeonRtp, neonInteger } from "./codec.js";
import {
  NeonError,
  type NeonReading,
  type NeonStreamDescriptor,
} from "./models.js";

export type NeonH264Sensor = "world" | "eyes";
export interface NeonH264Configuration {
  /** RFC6184 default0 when fmtp omits the parameter; interleaved mode2 is unsupported. */ readonly packetizationMode:
    0 | 1;
  /** Signaled six-digit profile/constraint/level string,not inferred by parsing SPS. */ readonly profileLevelId:
    string | undefined;
  /** Signaled RFC6381 avc1 string,undefined without profile-level-id; not a decoder-support claim. */ readonly codec:
    string | undefined;
  /** Owned SDP parameter-set NAL bytes,not automatically inserted into received media. */ readonly parameterSets: readonly Uint8Array[];
  /** Case-folded parameter names with exact trimmed values; full original fmtp stays in descriptor. */ readonly attributes: Readonly<
    Record<string, string>
  >;
}
/** Parse explicit H264/90000 video SDP parameters,without inventing dimensions,frame rate or decoder configuration. */
export function parseNeonH264Configuration(
  descriptor: NeonStreamDescriptor,
): NeonH264Configuration {
  if (
    !descriptor ||
    !["world", "eyes"].includes(descriptor.sensor) ||
    typeof descriptor.encoding !== "string" ||
    descriptor.encoding.toLowerCase() !== "h264" ||
    descriptor.clockRate !== 90000
  )
    throw new NeonError("unsupported");
  neonInteger(descriptor.payloadType, 0, 127);
  if (
    typeof descriptor.sdp !== "string" ||
    descriptor.sdp.length > 262144 ||
    (descriptor.fmtp !== undefined &&
      (typeof descriptor.fmtp !== "string" || descriptor.fmtp.length > 16384))
  )
    throw new NeonError("input");
  const attributes: Record<string, string> = Object.create(null);
  if (descriptor.fmtp !== undefined) {
    const fields = descriptor.fmtp.split(";");
    if (fields.length > 128) throw new NeonError("capacity");
    for (const field of fields) {
      if (!field.trim()) continue;
      const split = field.indexOf("="),
        name = field.slice(0, split).trim().toLowerCase(),
        value = field.slice(split + 1).trim();
      if (
        split < 1 ||
        !name ||
        !/^[a-z0-9!#$&^_.+\-]+$/.test(name) ||
        !value ||
        /[^\x20-\x7e]/.test(value) ||
        Object.hasOwn(attributes, name)
      )
        throw new NeonError("format");
      attributes[name] = value;
    }
  }
  const mode = attributes["packetization-mode"] ?? "0";
  if (!["0", "1"].includes(mode)) throw new NeonError("unsupported");
  const profile = attributes["profile-level-id"];
  if (profile !== undefined && !/^[0-9a-fA-F]{6}$/.test(profile))
    throw new NeonError("format");
  const parameterSets: Uint8Array[] = [];
  if (attributes["sprop-parameter-sets"] !== undefined) {
    const entries = attributes["sprop-parameter-sets"].split(",");
    if (entries.length > 32) throw new NeonError("capacity");
    let total = 0;
    for (const text of entries) {
      if (
        !text ||
        text.length > 8192 ||
        text.length % 4 !== 0 ||
        !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(
          text,
        )
      )
        throw new NeonError("format");
      let binary: string;
      try {
        binary = atob(text);
        if (btoa(binary) !== text) throw new NeonError("format");
      } catch {
        throw new NeonError("format");
      }
      const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
      total += bytes.length;
      if (total > 65536) throw new NeonError("capacity");
      if (
        !bytes.length ||
        bytes[0] & 128 ||
        ![7, 8, 13].includes(bytes[0] & 31)
      )
        throw new NeonError("format");
      parameterSets.push(bytes);
    }
  }
  return {
    packetizationMode: Number(mode) as 0 | 1,
    profileLevelId: profile?.toLowerCase(),
    codec: profile === undefined ? undefined : "avc1." + profile.toLowerCase(),
    parameterSets,
    attributes: Object.freeze(attributes),
  };
}
export interface NeonH264Nal {
  readonly type: number;
  readonly referenceIdc: number;
  /** Complete native H264 NAL,including its one-byte header and original emulation-prevention bytes. Not decoded pixels. */ readonly bytes: Uint8Array;
}
export type NeonH264DiscardReason =
  | "sequence-gap"
  | "fragment-expired"
  | "timestamp-changed"
  | "fragment-interrupted"
  | "orphan-fragment"
  | "duplicate"
  | "reordered"
  | "forbidden-bit"
  | "reserved-type"
  | "end-of-input";
export interface NeonH264Sequence {
  readonly status: "first" | "next" | "gap" | "duplicate" | "reordered";
  readonly missing: number;
}
interface OutputBase {
  readonly sensor: NeonH264Sensor;
  readonly ssrc: number;
  readonly rtpTimestamp: number;
  /** Last contributing RTP marker only; never proof of a complete video access unit or picture. */ readonly marker: boolean;
  /** First contributing reading's native clock evidence;undefined stays undefined even if a later packet gains an anchor. */ readonly timestampUnixNs:
    bigint | undefined;
  readonly sequence: NeonH264Sequence;
}
export type NeonH264Output = OutputBase &
  (
    | {
        readonly kind: "nal-units";
        readonly packetization: "single" | "stap-a" | "fu-a";
        readonly units: readonly NeonH264Nal[];
      }
    | { readonly kind: "discard"; readonly reason: NeonH264DiscardReason }
  );
export interface NeonH264Raw {
  readonly source: Readonly<SourceIdentity>;
  readonly descriptor: NeonStreamDescriptor;
  /** Owned exact contributing/affected packets,individual receipt/native timestamps and anchors. */ readonly readings: readonly NeonReading<NeonH264Sensor>[];
}
export type NeonH264Result = HealthPayload<NeonH264Output, NeonH264Raw>;
export interface NeonH264Options {
  readonly source: SourceIdentity;
  readonly descriptor: NeonStreamDescriptor;
  /** Optional explicit SSRC;otherwise the first accepted packet pins it for this lifetime. */ readonly expectedSsrc?: number;
  /** Default8MiB,max32MiB. */ readonly maxNalBytes?: number;
  /** Default8MiB,max32MiB aggregate complete RTP bytes retained for one fragmented NAL. */ readonly maxRetainedBytes?: number;
  /** Default4096,max65536 fragments per NAL,including empty FU payloads. */ readonly maxFragments?: number;
  /** Default128,max4096 members in a STAP-A. */ readonly maxAggregationUnits?: number;
  /** Default2s,max120s whole fragmented-NAL age;incoming fragments never renew it. */ readonly maxFragmentAgeMs?: number;
  /** Monotonic host clock for fragment age only;not a replacement for any source clock. */ readonly clock?: () => number;
}
export interface NeonH264Stats {
  readonly receivedPackets: number;
  readonly emittedUnits: number;
  readonly discardedPackets: number;
  readonly discardedFragments: number;
  readonly missingSequenceNumbers: number;
  readonly duplicatePackets: number;
  readonly reorderedPackets: number;
  readonly ignoredReservedFuBits: number;
  readonly pendingPackets: number;
  readonly pendingBytes: number;
  readonly pendingNalBytes: number;
}
export interface NeonH264Depacketizer {
  readonly closed: boolean;
  /** Snapshot one native reading. Emits complete NALs/discard records;pending FU-A returns an empty list.
   * No reordering/retransmission queue or partial-NAL output. Malformed/unsupported/ownership/budget errors are terminal.
   */ push(reading: NeonReading<NeonH264Sensor>): readonly NeonH264Result[];
  /** Explicitly expire a pending fragment using the host monotonic clock;no background timer. */ expire(): readonly NeonH264Result[];
  /** Emit an end-of-input discard for any pending fragment,then close. Never fabricates a completed NAL. */ finish(): readonly NeonH264Result[];
  /** Release pending state without delivering it;does not stop the upstream camera or connection. */ close(): void;
  stats(): NeonH264Stats;
}
/** Independent RFC6184 single/non-interleaved H264 NAL reassembly. Transport markers do not identify
 * complete pictures;SPS/PPS parsing,access-unit assembly,entropy decoding,audio and vendor tunnels are separate.
 */
export function createNeonH264Depacketizer(
  input: NeonH264Options,
): NeonH264Depacketizer {
  let source: Readonly<SourceIdentity>;
  try {
    source = createSource(input.source);
  } catch {
    throw new NeonError("input");
  }
  const descriptor = Object.freeze({ ...input.descriptor }),
    configuration = parseNeonH264Configuration(descriptor),
    maxNal = neonInteger(input.maxNalBytes ?? 8 * 1024 ** 2, 1, 32 * 1024 ** 2),
    maxRaw = neonInteger(
      input.maxRetainedBytes ?? 8 * 1024 ** 2,
      12,
      32 * 1024 ** 2,
    ),
    maxFragments = neonInteger(input.maxFragments ?? 4096, 1, 65536),
    maxUnits = neonInteger(input.maxAggregationUnits ?? 128, 1, 4096),
    maxAge = neonInteger(input.maxFragmentAgeMs ?? 2000, 1, 120000),
    clock = input.clock ?? (() => performance.now());
  if (typeof clock !== "function") throw new NeonError("input");
  let ssrc = input.expectedSsrc;
  if (ssrc !== undefined) neonInteger(ssrc, 0, 0xffffffff);
  let closed = false,
    lastSequence: number | undefined,
    lastRaw: Uint8Array | undefined,
    lastNow: number | undefined;
  let fragment:
    | {
        header: number;
        timestamp: number;
        start: number;
        readings: NeonReading<NeonH264Sensor>[];
        bytes: number;
        size: number;
        sequence: NeonH264Sequence;
      }
    | undefined;
  const counts = {
    receivedPackets: 0,
    emittedUnits: 0,
    discardedPackets: 0,
    discardedFragments: 0,
    missingSequenceNumbers: 0,
    duplicatePackets: 0,
    reorderedPackets: 0,
    ignoredReservedFuBits: 0,
  };
  const check = () => {
    if (closed) throw new NeonError("closed");
  };
  const now = () => {
    const value = clock();
    if (!Number.isFinite(value) || (lastNow !== undefined && value < lastNow))
      throw new NeonError("input");
    lastNow = value;
    return value;
  };
  function close() {
    closed = true;
    fragment = undefined;
    lastRaw = undefined;
  }
  function result(
    readings: readonly NeonReading<NeonH264Sensor>[],
    sequence: NeonH264Sequence,
    body:
      | { kind: "discard"; reason: NeonH264DiscardReason }
      | {
          kind: "nal-units";
          packetization: "single" | "stap-a" | "fu-a";
          units: readonly NeonH264Nal[];
        },
  ): NeonH264Result {
    const first = readings[0],
      last = readings.at(-1)!;
    if (body.kind === "discard") counts.discardedPackets += readings.length;
    else counts.emittedUnits += body.units.length;
    return healthReading(
      {
        sensor: descriptor.sensor as NeonH264Sensor,
        ssrc: first.packet.ssrc,
        rtpTimestamp: first.packet.timestamp,
        marker: last.packet.marker,
        timestampUnixNs: first.timestampUnixNs,
        sequence,
        ...body,
      },
      { source, descriptor, readings },
    );
  }
  function discard(reason: NeonH264DiscardReason): NeonH264Result | undefined {
    if (!fragment) return;
    const old = fragment;
    fragment = undefined;
    counts.discardedFragments++;
    return result(old.readings, old.sequence, { kind: "discard", reason });
  }
  function expireAt(time: number): NeonH264Result[] {
    return fragment && time - fragment.start >= maxAge
      ? [discard("fragment-expired")!]
      : [];
  }
  function snapshot(
    reading: NeonReading<NeonH264Sensor>,
  ): NeonReading<NeonH264Sensor> {
    if (
      !reading ||
      reading.sensor !== descriptor.sensor ||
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
  function push(input: NeonReading<NeonH264Sensor>): readonly NeonH264Result[] {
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
          : (packet.sequence - lastSequence + 65536) % 65536;
      const sequence: NeonH264Sequence = {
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
          packet.raw.some((b, i) => b !== lastRaw![i])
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
      lastRaw = Uint8Array.from(packet.raw);
      counts.missingSequenceNumbers += sequence.missing;
      if (sequence.status === "gap") {
        const dropped = discard("sequence-gap");
        if (dropped) events.push(dropped);
      }
      if (fragment && packet.timestamp !== fragment.timestamp)
        events.push(discard("timestamp-changed")!);
      if (!payload.length) throw new NeonError("format");
      const type = payload[0] & 31;
      if (type !== 28 && fragment)
        events.push(discard("fragment-interrupted")!);
      if (payload[0] & 128) {
        const dropped = discard("forbidden-bit");
        if (dropped) events.push(dropped);
        events.push(
          result([reading], sequence, {
            kind: "discard",
            reason: "forbidden-bit",
          }),
        );
        return events;
      }
      const nal = (bytes: Uint8Array): NeonH264Nal => {
        if (bytes.length > maxNal) throw new NeonError("capacity");
        return {
          type: bytes[0] & 31,
          referenceIdc: (bytes[0] >> 5) & 3,
          bytes,
        };
      };
      if (type >= 1 && type <= 23) {
        events.push(
          result([reading], sequence, {
            kind: "nal-units",
            packetization: "single",
            units: [nal(payload)],
          }),
        );
        return events;
      }
      if (type === 0 || type >= 30) {
        events.push(
          result([reading], sequence, {
            kind: "discard",
            reason: "reserved-type",
          }),
        );
        return events;
      }
      if (configuration.packetizationMode !== 1)
        throw new NeonError("unsupported");
      if (type === 24) {
        const units: NeonH264Nal[] = [];
        let offset = 1,
          total = 0,
          forbidden = false;
        while (offset < payload.length) {
          if (units.length >= maxUnits) throw new NeonError("capacity");
          if (offset + 2 > payload.length) throw new NeonError("format");
          const size = payload[offset] * 256 + payload[offset + 1];
          offset += 2;
          if (!size || offset + size > payload.length)
            throw new NeonError("format");
          const bytes = payload.subarray(offset, offset + size),
            memberType = bytes[0] & 31;
          if (memberType < 1 || memberType > 23) throw new NeonError("format");
          forbidden ||= !!(bytes[0] & 128);
          total += size;
          if (total > maxNal) throw new NeonError("capacity");
          units.push(nal(bytes));
          offset += size;
        }
        if (!units.length) throw new NeonError("format");
        events.push(
          forbidden
            ? result([reading], sequence, {
                kind: "discard",
                reason: "forbidden-bit",
              })
            : result([reading], sequence, {
                kind: "nal-units",
                packetization: "stap-a",
                units,
              }),
        );
        return events;
      }
      if (type !== 28) throw new NeonError("unsupported");
      if (payload.length < 2) throw new NeonError("format");
      const start = !!(payload[1] & 128),
        end = !!(payload[1] & 64),
        nalType = payload[1] & 31,
        header = (payload[0] & 224) | nalType;
      if (payload[1] & 32) counts.ignoredReservedFuBits++;
      if ((start && end) || nalType < 1 || nalType > 23)
        throw new NeonError("format");
      if (start) {
        const dropped = discard("fragment-interrupted");
        if (dropped) events.push(dropped);
        fragment = {
          header,
          timestamp: packet.timestamp,
          start: time,
          readings: [],
          bytes: 0,
          size: 1,
          sequence,
        };
      }
      if (!fragment) {
        events.push(
          result([reading], sequence, {
            kind: "discard",
            reason: "orphan-fragment",
          }),
        );
        return events;
      }
      if (fragment.header !== header) throw new NeonError("format");
      fragment.bytes += packet.raw.length;
      fragment.size += payload.length - 2;
      if (
        fragment.bytes > maxRaw ||
        fragment.size > maxNal ||
        fragment.readings.length >= maxFragments
      )
        throw new NeonError("capacity");
      fragment.readings.push(reading);
      if (end) {
        const current = fragment;
        fragment = undefined;
        const bytes = new Uint8Array(current.size);
        bytes[0] = current.header;
        let offset = 1;
        for (const part of current.readings) {
          bytes.set(part.packet.payload.subarray(2), offset);
          offset += part.packet.payload.length - 2;
        }
        events.push(
          result(current.readings, current.sequence, {
            kind: "nal-units",
            packetization: "fu-a",
            units: [nal(bytes)],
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
    stats: () => ({
      ...counts,
      pendingPackets: fragment?.readings.length ?? 0,
      pendingBytes: fragment?.bytes ?? 0,
      pendingNalBytes: fragment?.size ?? 0,
    }),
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
      const pending = discard("end-of-input");
      close();
      return pending ? [pending] : [];
    },
  });
}
/** Explicit four-byte-start-code concatenation of complete NALs. No SPS/PPS insertion,access-unit inference or codec decode. */
export function neonH264AnnexB(
  units: readonly NeonH264Nal[],
  maxBytes = 16 * 1024 ** 2,
): Uint8Array {
  neonInteger(maxBytes, 4, 64 * 1024 ** 2);
  if (!Array.isArray(units) || !units.length || units.length > 4096)
    throw new NeonError("input");
  let total = 0;
  for (const unit of units) {
    if (
      !(unit.bytes instanceof Uint8Array) ||
      !(unit.bytes.buffer instanceof ArrayBuffer) ||
      !unit.bytes.length
    )
      throw new NeonError("input");
    total += 4 + unit.bytes.length;
    if (total > maxBytes) throw new NeonError("capacity");
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const unit of units) {
    bytes.set([0, 0, 0, 1], offset);
    offset += 4;
    bytes.set(unit.bytes, offset);
    offset += unit.bytes.length;
  }
  return bytes;
}
