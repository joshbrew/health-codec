import { callbackDevice } from "../../api/callback.js";
import type { LocalCallbacks, LocalConnection } from "../../api/callback.js";
import { createAds1299Decoder, Ads1299Error } from "./decoder.js";
import type {
  Ads1299Config,
  Ads1299Channels,
  Ads1299DecodedBatch,
} from "./decoder.js";
export type Ads1299Metric = "eeg" | "emg" | "ecg" | "eog";
export interface Ads1299CaptureTiming {
  /** Host-provided capture-clock identity; not an ADC frame field or verified UTC synchronization. */
  readonly clockId: string;
  readonly basis: "host-unix" | "host-monotonic" | "device" | "sample-counter";
  readonly unit:
    "seconds" | "milliseconds" | "nanoseconds" | "ticks" | "samples";
  /** One original value per transaction. BigInt64 retains nanosecond/tick precision. */
  readonly timestamps: Float64Array | BigInt64Array;
}
/** One canonical producer shape: complete transactions from one configured ADC, plus optional original capture timing. */
export interface Ads1299Capture {
  readonly transactions: readonly Uint8Array[];
  readonly timing?: Ads1299CaptureTiming;
}
export interface Ads1299CapturedBatch<
  C extends Ads1299Channels = Ads1299Channels,
> extends Ads1299DecodedBatch<C> {
  /** Separate from nativeClock:null: this timing is supplied by the host capture bridge. */
  readonly capture: Ads1299CaptureTiming | null;
}
export interface Ads1299SourceConnection extends LocalConnection {
  /** Optional host-owned acquisition controls. The factory does not synthesize SPI/GPIO commands. */
  start?(): unknown | Promise<unknown>;
  stop?(): unknown | Promise<unknown>;
}
export interface Ads1299DeviceOptions<
  C extends Ads1299Channels,
  Input,
  Connection extends Ads1299SourceConnection,
> extends Ads1299Config<C> {
  readonly id?: string;
  /** Host bridge transport, default spi. Does not assert browser-native SPI availability. */
  readonly transport?: string;
  /** Setup owns the raw source. Each push contains a bounded array of complete transactions and optional original capture times.
   * Await push() where the host can honor credit. Errors/overflow close the owned source instead of overwriting samples.
   */
  readonly connect: (
    input: Input,
    callbacks: LocalCallbacks<Ads1299Capture>,
    signal: AbortSignal,
  ) => Promise<Connection>;
  readonly maxBufferedReadings?: number;
  readonly maxBufferedBytes?: number;
  /** Maximum whole frames per push, default64, range1..256. Larger input arrays fail before decoding. */
  readonly maxBatchFrames?: number;
}
/** Common single-modality workflow over a host-owned raw ADC transaction source. Physiology follows actual sensor/electrode configuration.
 * Native host methods remain typed on .api.connection(). The ADC does not itself establish EEG/EMG/ECG/EOG, identity or timing.
 */
export function ads1299Device<
  const Metric extends Ads1299Metric,
  C extends Ads1299Channels,
  Input,
  Connection extends Ads1299SourceConnection,
>(metric: Metric, options: Ads1299DeviceOptions<C, Input, Connection>) {
  options = { ...options };
  if (!["eeg", "emg", "ecg", "eog"].includes(metric))
    throw new Ads1299Error("input");
  const decoder = createAds1299Decoder(options),
    max = options.maxBatchFrames ?? 64;
  if (
    !Number.isInteger(max) ||
    max < 1 ||
    max > 256 ||
    typeof options.connect !== "function"
  )
    throw new Ads1299Error("input");
  const route = {
    select: (batch: Ads1299CapturedBatch<C>) => batch,
    start: (c: Connection) => c.start?.(),
    stop: (c: Connection) => c.stop?.(),
  };
  return callbackDevice({
    id: options.id ?? "ads1299-spi",
    transport: options.transport ?? "spi",
    bufferWhileIdle: false,
    maxBufferedReadings: options.maxBufferedReadings,
    maxBufferedBytes: options.maxBufferedBytes,
    retainedBytes: (batch: Ads1299CapturedBatch<C>) =>
      2048 +
      batch.raw.byteLength +
      batch.counts.byteLength +
      (batch.nominalVolts?.byteLength ?? 0) +
      batch.status.words.byteLength +
      batch.status.leadOffPositive.byteLength +
      batch.status.leadOffNegative.byteLength +
      batch.status.gpio.byteLength +
      (batch.capture?.timestamps.byteLength ?? 0),
    connect: (
      input: Input,
      callbacks: LocalCallbacks<Ads1299CapturedBatch<C>>,
      signal: AbortSignal,
    ) => {
      const rejected = (error: unknown): never => {
        callbacks.fail(error);
        throw error;
      };
      let format: string | null | undefined;
      return options.connect(
        input,
        {
          push(value) {
            try {
              const inputs = value?.transactions;
              if (
                !Array.isArray(inputs) ||
                inputs.length < 1 ||
                inputs.length > max
              )
                throw new Ads1299Error("capacity");
              let capture: Ads1299CaptureTiming | null = null;
              if (value.timing !== undefined) {
                const t = value.timing,
                  times = t?.timestamps;
                if (
                  !t ||
                  typeof t.clockId !== "string" ||
                  !t.clockId.length ||
                  t.clockId.length > 256 ||
                  ![
                    "host-unix",
                    "host-monotonic",
                    "device",
                    "sample-counter",
                  ].includes(t.basis) ||
                  ![
                    "seconds",
                    "milliseconds",
                    "nanoseconds",
                    "ticks",
                    "samples",
                  ].includes(t.unit) ||
                  !(
                    times instanceof Float64Array ||
                    times instanceof BigInt64Array
                  ) ||
                  !(times.buffer instanceof ArrayBuffer) ||
                  times.length !== inputs.length ||
                  (times instanceof Float64Array &&
                    !times.every(Number.isFinite))
                )
                  throw new Ads1299Error("input");
                const timestamps =
                  times instanceof Float64Array
                    ? new Float64Array(times)
                    : new BigInt64Array(times);
                // Copy only the supplied view; no conversion of clocks or integer precision.
                capture = Object.freeze({
                  clockId: t.clockId,
                  basis: t.basis,
                  unit: t.unit,
                  timestamps,
                });
              }
              const next = capture
                ? JSON.stringify([
                    capture.clockId,
                    capture.basis,
                    capture.unit,
                    capture.timestamps instanceof BigInt64Array
                      ? "int64"
                      : "float64",
                  ])
                : null;
              if (format !== undefined && format !== next)
                throw new Ads1299Error("format");
              const batch = decoder.decodeBatch(inputs);
              format = next;
              return callbacks
                .push(Object.freeze({ ...batch, capture }))
                .catch(rejected);
            } catch (error) {
              callbacks.fail(error);
              return Promise.reject(error);
            }
          },
          fail: callbacks.fail,
        },
        signal,
      );
    },
    routes: { [metric]: route } as { [K in Metric]: typeof route },
  });
}
