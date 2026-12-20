export class BrainAliveError extends Error {
  constructor(readonly code: "input" | "format" | "configuration") {
    super(`BrainAlive ${code}`);
    this.name = "BrainAliveError";
  }
}
export interface BrainAliveScale {
  /** Host-verified actual differential reference voltage; not inferred from the configuration's raw code. */
  readonly referenceVolts: number;
  /** Expected uninterpreted reference code, used to reject an observed configuration change. */
  readonly referenceRaw: number;
  readonly internalGain: number;
  readonly externalGain: number;
}
export interface BrainAliveOptions {
  readonly scale?: BrainAliveScale;
}
export interface BrainAliveConfiguration {
  readonly kind: "configuration";
  readonly internalGain: number;
  readonly externalGain: number;
  /** Raw uint16 configuration value. Its physical unit/encoding requires firmware verification. */
  readonly referenceRaw: number;
  /** Exact eight bytes, including undocumented fields. No automatic calibration or configuration write. */
  readonly raw: Uint8Array;
}
export interface BrainAliveSignal {
  readonly kind: "signal";
  readonly sampleCount: 5;
  readonly eeg: {
    readonly layout: "sample-major";
    readonly channels: 8;
    readonly sampleCount: 5;
    readonly counts: Int32Array;
    readonly nominalMicrovolts: Float64Array | undefined;
  };
  readonly accelerometer: {
    readonly layout: "sample-major";
    readonly channels: 3;
    readonly sampleCount: 5;
    readonly counts: Int16Array;
    readonly unit: "unknown";
  };
  readonly gyroscope: {
    readonly layout: "sample-major";
    readonly channels: 3;
    readonly sampleCount: 5;
    readonly counts: Int16Array;
    readonly unit: "unknown";
  };
  readonly counters: Uint8Array;
  readonly markers: Uint8Array;
  readonly scale: Readonly<BrainAliveScale> | null;
  /** Complete owned220-byte notification; each44-byte record retains its unknown header/reserved/trailer fields. */
  readonly raw: Uint8Array;
  readonly nativeClock: null;
  readonly hardwareLossKnown: false;
}
export type BrainAliveReading = BrainAliveConfiguration | BrainAliveSignal;
function bytes(value: Uint8Array) {
  if (!(value instanceof Uint8Array) || !(value.buffer instanceof ArrayBuffer))
    throw new BrainAliveError("input");
}
/** Independent, bounded BA_FLEX notification decoder based on the pinned source layout.
 * This is not the leaking native driver and does not allocate one object per sample. No clock, contact quality or measured calibration is invented.
 */
export function createBrainAliveDecoder(options: BrainAliveOptions = {}) {
  let scale: Readonly<BrainAliveScale> | null = null;
  if (options.scale !== undefined) {
    const s = options.scale;
    if (
      !s ||
      !Number.isFinite(s.referenceVolts) ||
      s.referenceVolts <= 0 ||
      s.referenceVolts > 100 ||
      !Number.isInteger(s.referenceRaw) ||
      s.referenceRaw < 0 ||
      s.referenceRaw > 65535 ||
      !Number.isInteger(s.internalGain) ||
      s.internalGain < 1 ||
      s.internalGain > 255 ||
      !Number.isInteger(s.externalGain) ||
      s.externalGain < 1 ||
      s.externalGain > 255
    )
      throw new BrainAliveError("input");
    scale = Object.freeze({
      referenceVolts: s.referenceVolts,
      referenceRaw: s.referenceRaw,
      internalGain: s.internalGain,
      externalGain: s.externalGain,
    });
  }
  return Object.freeze({
    decode(input: Uint8Array): BrainAliveReading {
      bytes(input);
      if (input.length === 8) {
        if (input[0] !== 0x0a || input[2] !== 7 || input[7] !== 0x0d)
          throw new BrainAliveError("format");
        const raw = new Uint8Array(input),
          result: BrainAliveConfiguration = Object.freeze({
            kind: "configuration",
            internalGain: raw[3],
            externalGain: raw[4],
            referenceRaw: (raw[5] << 8) | raw[6],
            raw,
          });
        if (
          scale &&
          (scale.internalGain !== result.internalGain ||
            scale.externalGain !== result.externalGain ||
            scale.referenceRaw !== result.referenceRaw)
        )
          throw new BrainAliveError("configuration");
        return result;
      }
      if (input.length !== 220) throw new BrainAliveError("format");
      const raw = new Uint8Array(input),
        view = new DataView(raw.buffer),
        counts = new Int32Array(40),
        accel = new Int16Array(15),
        gyro = new Int16Array(15),
        counters = new Uint8Array(5),
        markers = new Uint8Array(5),
        nominalMicrovolts = scale ? new Float64Array(40) : undefined;
      const step = scale
        ? (scale.referenceVolts * 1000000) /
          (scale.internalGain * scale.externalGain * 8388607)
        : 0;
      for (let sample = 0; sample < 5; sample++) {
        const offset = sample * 44;
        for (let channel = 0; channel < 8; channel++) {
          const p = offset + 4 + channel * 3,
            word = (raw[p] << 16) | (raw[p + 1] << 8) | raw[p + 2],
            value = (word << 8) >> 8,
            index = sample * 8 + channel;
          counts[index] = value;
          if (nominalMicrovolts) nominalMicrovolts[index] = value * step;
        }
        for (let axis = 0; axis < 3; axis++) {
          accel[sample * 3 + axis] = view.getInt16(
            offset + 28 + axis * 2,
            false,
          );
          gyro[sample * 3 + axis] = view.getInt16(
            offset + 34 + axis * 2,
            false,
          );
        }
        counters[sample] = raw[offset + 41];
        markers[sample] = raw[offset + 42];
      }
      return Object.freeze({
        kind: "signal",
        sampleCount: 5,
        eeg: Object.freeze({
          layout: "sample-major",
          channels: 8,
          sampleCount: 5,
          counts,
          nominalMicrovolts,
        }),
        accelerometer: Object.freeze({
          layout: "sample-major",
          channels: 3,
          sampleCount: 5,
          counts: accel,
          unit: "unknown",
        }),
        gyroscope: Object.freeze({
          layout: "sample-major",
          channels: 3,
          sampleCount: 5,
          counts: gyro,
          unit: "unknown",
        }),
        counters,
        markers,
        scale,
        raw,
        nativeClock: null,
        hardwareLossKnown: false,
      });
    },
  });
}
