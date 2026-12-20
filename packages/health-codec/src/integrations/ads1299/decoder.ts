export type Ads1299Channels = 4 | 6 | 8;
export type Ads1299Gain = 1 | 2 | 4 | 6 | 8 | 12 | 24;
export interface Ads1299Scale {
  /** Host-verified differential reference voltage. No internal-reference default is inferred. */
  readonly referenceVolts: number;
  /** Actual programmed gain, one common value or one per channel. */
  readonly gain: Ads1299Gain | readonly Ads1299Gain[];
}
export interface Ads1299Config<C extends Ads1299Channels = Ads1299Channels> {
  readonly channels: C;
  readonly scale?: Ads1299Scale;
}
export interface Ads1299Status {
  readonly word: number;
  /** Raw LOFF_STATP bits. Validity depends on the externally configured lead-off sensing registers. */
  readonly leadOffPositive: number;
  /** Raw LOFF_STATN bits; not a universal electrode/contact-quality verdict. */
  readonly leadOffNegative: number;
  /** Data bits [7:4] of the GPIO register, represented as the output status nibble. */
  readonly gpio: number;
}
export interface Ads1299Frame<C extends Ads1299Channels = Ads1299Channels> {
  readonly channels: C;
  /** Exact signed24-bit ADC words, in native channel order. No rectification, offset or filter. */
  readonly counts: Int32Array;
  /** Nominal differential volts, only when an explicit reference/gain is supplied. Not measured calibration. */
  readonly nominalVolts: Float64Array | undefined;
  readonly scale: {
    readonly referenceVolts: number;
    readonly gains: readonly Ads1299Gain[];
  } | null;
  readonly status: Ads1299Status;
  /** Exact owned status+sample bytes; unrelated backing-buffer ranges are never retained. */
  readonly raw: Uint8Array;
  /** The SPI frame carries neither a sample counter nor a timestamp. */
  readonly nativeClock: null;
}
export interface Ads1299Decoder<C extends Ads1299Channels = Ads1299Channels> {
  readonly channels: C;
  readonly frameBytes: number;
  readonly scale: Ads1299Frame<C>["scale"];
  /** One already-aligned SPI conversion transaction. No stream resynchronization or daisy-chain inference. */
  decode(bytes: Uint8Array): Ads1299Frame<C>;
  /** Up to256 complete transactions from the same configured ADC. Allocates arrays per batch, not per sample. */
  decodeBatch(transactions: readonly Uint8Array[]): Ads1299DecodedBatch<C>;
}
export interface Ads1299DecodedBatch<
  C extends Ads1299Channels = Ads1299Channels,
> {
  readonly channels: C;
  readonly sampleCount: number;
  readonly layout: "sample-major";
  /** counts[sample * channels + channel] is the original signed24-bit word. */
  readonly counts: Int32Array;
  readonly nominalVolts: Float64Array | undefined;
  readonly scale: Ads1299Frame<C>["scale"];
  readonly status: {
    readonly words: Uint32Array;
    readonly leadOffPositive: Uint8Array;
    readonly leadOffNegative: Uint8Array;
    readonly gpio: Uint8Array;
  };
  /** Consecutive unchanged conversion transactions; frameBytes locates each boundary. */
  readonly raw: Uint8Array;
  readonly frameBytes: number;
  readonly nativeClock: null;
  readonly hardwareLossKnown: false;
}
export class Ads1299Error extends Error {
  constructor(readonly code: "input" | "format" | "capacity") {
    super(`ADS1299 ${code}`);
    this.name = "Ads1299Error";
  }
}
const gains = new Set([1, 2, 4, 6, 8, 12, 24]);
/** Independent TI ADS1299 conversion-frame decoder. Configure once, then decode in a host worker or acquisition loop.
 * Counts always retain signed two's-complement precision. Optional voltage LSB = Vref/(gain*2^23), not Vref/(2^24-1).
 * Does not open SPI/GPIO, read registers, label physiology, infer timing, or repair already transformed SDK values.
 */
export function createAds1299Decoder<C extends Ads1299Channels>(
  config: Ads1299Config<C>,
): Ads1299Decoder<C> {
  if (!config || ![4, 6, 8].includes(config.channels))
    throw new Ads1299Error("input");
  const channels = config.channels,
    frameBytes = 3 + channels * 3;
  let scale: Ads1299Frame<C>["scale"] = null;
  let steps: readonly number[] | undefined;
  if (config.scale !== undefined) {
    if (!config.scale || typeof config.scale !== "object")
      throw new Ads1299Error("input");
    const { referenceVolts, gain } = config.scale;
    const selected =
      typeof gain === "number"
        ? (Array(channels).fill(gain) as Ads1299Gain[])
        : Array.isArray(gain) && gain.length === channels
          ? Array.from({ length: channels }, (_, i) => gain[i])
          : [];
    if (
      !Number.isFinite(referenceVolts) ||
      referenceVolts <= 0 ||
      selected.length !== channels ||
      selected.some((n) => !gains.has(n))
    )
      throw new Ads1299Error("input");
    steps = selected.map((n) => referenceVolts / n / 8388608);
    if (steps.some((n) => !Number.isFinite(n) || n <= 0))
      throw new Ads1299Error("input");
    scale = Object.freeze({ referenceVolts, gains: Object.freeze(selected) });
  }
  const validate = (bytes: Uint8Array) => {
    if (
      !(bytes instanceof Uint8Array) ||
      !(bytes.buffer instanceof ArrayBuffer) ||
      bytes.length !== frameBytes ||
      bytes[0] >>> 4 !== 12
    )
      throw new Ads1299Error("format");
  };
  // One canonical signed-word loop for both single-transaction and bulk reads.
  const read = (
    raw: Uint8Array,
    base: number,
    counts: Int32Array,
    volts: Float64Array | undefined,
    row: number,
  ) => {
    for (let i = 0, offset = base + 3; i < channels; i++, offset += 3) {
      const word =
        (raw[offset] << 16) | (raw[offset + 1] << 8) | raw[offset + 2];
      counts[row + i] = (word << 8) >> 8;
      if (volts) volts[row + i] = counts[row + i] * steps![i];
    }
    return (raw[base] << 16) | (raw[base + 1] << 8) | raw[base + 2];
  };
  return Object.freeze({
    channels,
    frameBytes,
    scale,
    decode(bytes: Uint8Array): Ads1299Frame<C> {
      validate(bytes);
      const raw = new Uint8Array(frameBytes),
        counts = new Int32Array(channels),
        nominalVolts = steps ? new Float64Array(channels) : undefined;
      raw.set(bytes);
      const word = read(raw, 0, counts, nominalVolts, 0);
      return Object.freeze({
        channels,
        counts,
        nominalVolts,
        scale,
        status: Object.freeze({
          word,
          leadOffPositive: (word >>> 12) & 255,
          leadOffNegative: (word >>> 4) & 255,
          gpio: word & 15,
        }),
        raw,
        nativeClock: null,
      });
    },
    decodeBatch(transactions: readonly Uint8Array[]): Ads1299DecodedBatch<C> {
      if (
        !Array.isArray(transactions) ||
        !transactions.length ||
        transactions.length > 256
      )
        throw new Ads1299Error("capacity");
      for (const bytes of transactions) validate(bytes);
      const sampleCount = transactions.length,
        raw = new Uint8Array(frameBytes * sampleCount),
        counts = new Int32Array(channels * sampleCount),
        nominalVolts = steps ? new Float64Array(counts.length) : undefined;
      const words = new Uint32Array(sampleCount),
        leadOffPositive = new Uint8Array(sampleCount),
        leadOffNegative = new Uint8Array(sampleCount),
        gpio = new Uint8Array(sampleCount);
      for (let sample = 0; sample < sampleCount; sample++) {
        const bytes = transactions[sample],
          base = sample * frameBytes;
        raw.set(bytes, base);
        const word = read(raw, base, counts, nominalVolts, sample * channels);
        words[sample] = word;
        leadOffPositive[sample] = (word >>> 12) & 255;
        leadOffNegative[sample] = (word >>> 4) & 255;
        gpio[sample] = word & 15;
      }
      return Object.freeze({
        channels,
        sampleCount,
        layout: "sample-major",
        counts,
        nominalVolts,
        scale,
        status: Object.freeze({
          words,
          leadOffPositive,
          leadOffNegative,
          gpio,
        }),
        raw,
        frameBytes,
        nativeClock: null,
        hardwareLossKnown: false,
      });
    },
  });
}
