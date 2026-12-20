export class AavaaV3Error extends Error {
  constructor(
    readonly code: "input" | "format" | "capacity" | "failed" | "truncated",
  ) {
    super(`AAVAA V3 ${code}`);
    this.name = "AavaaV3Error";
  }
}
export interface AavaaV3Options {
  /** Pin the actual firmware's float byte order. The audited x86 native driver implicitly assumes little endian. */
  readonly floatByteOrder: "little" | "big";
  /** Pin the actual firmware's uint32 tick byte order. No host-endian reinterpret cast. */
  readonly tickByteOrder: "little" | "big";
  /** Optional host-verified analog settings; nominal scaling only, never implicit SDK4.5V/gain12 defaults. */
  readonly scale?: { readonly referenceVolts: number; readonly gain: number };
}
export interface AavaaV3Batch {
  readonly sampleCount: number;
  readonly electrical: {
    readonly layout: "sample-major";
    readonly sampleCount: number;
    readonly channels: 8;
    readonly values: Float32Array;
    readonly unit: "unknown";
    readonly nominalMicrovolts: Float64Array | undefined;
  };
  /** Three signed big-endian int16 words. Their physical units/axis convention are not verified. Not an accelerometer/gyro getter. */
  readonly rotation: {
    readonly layout: "sample-major";
    readonly sampleCount: number;
    readonly channels: 3;
    readonly words: Int16Array;
    readonly unit: "unknown";
  };
  readonly counters: Uint8Array;
  readonly batteryBytes: Uint8Array;
  readonly imuStatus: Uint8Array;
  readonly ticks: Uint32Array;
  /** Source-documented nominal10us tick; raw uint32 values remain separate, with no rollover extension or UTC inference. */
  readonly nominalTickSeconds: 0.00001;
  readonly scale: Readonly<NonNullable<AavaaV3Options["scale"]>> | null;
  readonly wireFormat: {
    readonly floatByteOrder: "little" | "big";
    readonly tickByteOrder: "little" | "big";
    readonly rotationByteOrder: "big";
  };
  /** Complete owned47-byte records. NaN payload bits, unknown status fields and exact wire floats remain available here. */
  readonly raw: Uint8Array;
  readonly hardwareLossKnown: false;
}
export interface AavaaV3Notification {
  readonly kind: "signal-notification";
  /** Original owned notification, including undocumented1-byte or3-byte envelope prefix. */
  readonly raw: Uint8Array;
  readonly prefixBytes: 1 | 3;
  readonly batch: AavaaV3Batch | null;
  readonly pendingBytes: number;
}
export interface AavaaV3Status {
  readonly kind: "status";
  readonly raw: Uint8Array;
  /** The native source copies bytes after the first prefix, beginning with '@'. Encoding/field meanings are not inferred. */
  readonly body: Uint8Array;
}
function bytes(value: Uint8Array, min: number, max: number) {
  if (!(value instanceof Uint8Array) || !(value.buffer instanceof ArrayBuffer))
    throw new AavaaV3Error("input");
  if (value.length < min) throw new AavaaV3Error("format");
  if (value.length > max) throw new AavaaV3Error("capacity");
}
/** Explicit non-streaming status path; not automatically mixed into acquisition frames. */
export function decodeAavaaV3Status(input: Uint8Array): AavaaV3Status {
  bytes(input, 2, 244);
  if (input[1] !== 0x40) throw new AavaaV3Error("format");
  const raw = new Uint8Array(input);
  return Object.freeze({ kind: "status", raw, body: raw.subarray(1) });
}
/** Independent bounded V3 wire decoder. The host must select normal signal mode and validate the actual firmware/byte orders.
 * Notifications follow the pinned layout:244 bytes=>3-byte prefix;2..243 bytes=>1-byte prefix. No CRC, identity or quality attestation is implied.
 */
export function createAavaaV3Decoder(options: AavaaV3Options) {
  if (
    !options ||
    !["little", "big"].includes(options.floatByteOrder) ||
    !["little", "big"].includes(options.tickByteOrder)
  )
    throw new AavaaV3Error("input");
  const wireFormat = Object.freeze({
    floatByteOrder: options.floatByteOrder,
    tickByteOrder: options.tickByteOrder,
    rotationByteOrder: "big" as const,
  });
  let scale: Readonly<NonNullable<AavaaV3Options["scale"]>> | null = null;
  if (options.scale !== undefined) {
    const s = options.scale;
    if (
      !s ||
      !Number.isFinite(s.referenceVolts) ||
      s.referenceVolts <= 0 ||
      s.referenceVolts > 100 ||
      !Number.isFinite(s.gain) ||
      s.gain <= 0 ||
      s.gain > 1000000
    )
      throw new AavaaV3Error("input");
    scale = Object.freeze({ referenceVolts: s.referenceVolts, gain: s.gain });
  }
  const floatLittle = wireFormat.floatByteOrder === "little",
    tickLittle = wireFormat.tickByteOrder === "little",
    step = scale
      ? (scale.referenceVolts / (8388607 * scale.gain)) * 1000000
      : 0;
  let pending = new Uint8Array(0),
    failed = false,
    notifications = 0,
    frames = 0;
  function decodeFrames(input: Uint8Array): AavaaV3Batch {
    bytes(input, 47, 47 * 256);
    if (input.length % 47) throw new AavaaV3Error("format");
    for (let offset = 0; offset < input.length; offset += 47)
      if (input[offset] !== 0xa0 || input[offset + 46] !== 0xc0)
        throw new AavaaV3Error("format");
    const raw = new Uint8Array(input),
      view = new DataView(raw.buffer),
      sampleCount = raw.length / 47,
      values = new Float32Array(sampleCount * 8),
      words = new Int16Array(sampleCount * 3),
      counters = new Uint8Array(sampleCount),
      batteryBytes = new Uint8Array(sampleCount),
      imuStatus = new Uint8Array(sampleCount),
      ticks = new Uint32Array(sampleCount),
      nominalMicrovolts = scale ? new Float64Array(sampleCount * 8) : undefined;
    for (let sample = 0; sample < sampleCount; sample++) {
      const offset = sample * 47;
      for (let channel = 0; channel < 8; channel++) {
        const index = sample * 8 + channel,
          value = view.getFloat32(offset + 2 + channel * 4, floatLittle);
        values[index] = value;
        if (nominalMicrovolts) nominalMicrovolts[index] = value * step;
      }
      for (let axis = 0; axis < 3; axis++)
        words[sample * 3 + axis] = view.getInt16(offset + 34 + axis * 2, false);
      counters[sample] = raw[offset + 1];
      batteryBytes[sample] = raw[offset + 40];
      imuStatus[sample] = raw[offset + 41];
      ticks[sample] = view.getUint32(offset + 42, tickLittle);
    }
    return Object.freeze({
      sampleCount,
      electrical: Object.freeze({
        layout: "sample-major",
        sampleCount,
        channels: 8,
        values,
        unit: "unknown",
        nominalMicrovolts,
      }),
      rotation: Object.freeze({
        layout: "sample-major",
        sampleCount,
        channels: 3,
        words,
        unit: "unknown",
      }),
      counters,
      batteryBytes,
      imuStatus,
      ticks,
      nominalTickSeconds: 0.00001,
      scale,
      wireFormat,
      raw,
      hardwareLossKnown: false,
    });
  }
  return Object.freeze({
    decodeFrames,
    decode(input: Uint8Array): AavaaV3Notification {
      if (failed) throw new AavaaV3Error("failed");
      try {
        bytes(input, 2, 244);
        const prefixBytes = input.length === 244 ? 3 : 1,
          raw = new Uint8Array(input),
          payload = raw.subarray(prefixBytes),
          joined = new Uint8Array(pending.length + payload.length);
        joined.set(pending);
        joined.set(payload, pending.length);
        // Explicitly aligned signal-only acquisition. A malformed record is visible and terminal; no scan through float payloads for a guessed sync byte.
        const count = Math.floor(joined.length / 47),
          length = count * 47;
        if (joined.length && joined[0] !== 0xa0)
          throw new AavaaV3Error("format");
        const batch = count ? decodeFrames(joined.subarray(0, length)) : null;
        const tail = joined.subarray(length);
        if (tail.length && tail[0] !== 0xa0) throw new AavaaV3Error("format");
        pending = tail.slice();
        notifications++;
        frames += count;
        return Object.freeze({
          kind: "signal-notification",
          raw,
          prefixBytes,
          batch,
          pendingBytes: pending.length,
        });
      } catch (error) {
        failed = true;
        pending = new Uint8Array(0);
        throw error;
      }
    },
    /** Validate a finite capture. A common getter may stop mid-record; inspect stop diagnostics instead of silently treating it as complete. */
    finish() {
      if (failed) throw new AavaaV3Error("failed");
      if (pending.length) {
        failed = true;
        pending = new Uint8Array(0);
        throw new AavaaV3Error("truncated");
      }
    },
    /** Only reset at an explicit source acquisition boundary; never use this to hide corrupt live data. */
    reset() {
      pending = new Uint8Array(0);
      failed = false;
      notifications = 0;
      frames = 0;
    },
    stats() {
      return Object.freeze({
        pendingBytes: pending.length,
        failed,
        notifications,
        frames,
      });
    },
  });
}
