import { createSource } from "../../core/index.js";
import { HealthImportError, importInteger } from "../../files/binary.js";
import {
  pullDevice,
  type PullRoute,
  type PullDeviceDefinition,
} from "../../api/pull.js";
import { prs1Selector } from "./selector.js";
import { ownedPrs1Connection } from "./connection.js";
import type {
  PhilipsPrs1Selector,
  PhilipsPrs1Header,
  PhilipsPrs1Chunk,
} from "./types.js";
import type {
  PhilipsSignalKind,
  PhilipsSignalProfile,
  PhilipsSignalPins,
  PhilipsSignalLimits,
  PhilipsSignalDeviceOptions,
  PhilipsSignalCoverage,
  PhilipsSignalBatch,
  PhilipsSignalReading,
  PhilipsSignalConnection,
  PhilipsFlowSeries,
  PhilipsPressureSeries,
  PhilipsPulseSeries,
  PhilipsOxygenSeries,
} from "./signal-types.js";

/** Pinned loader family/version and pressure-gain facts;not a supported-model/firmware whitelist.
 * Selected body admission additionally requires exact header/descriptor/bit-width/trailing/count/CRC contracts.
 */
export const philipsSignalProfiles = Object.freeze({
  f0v2: Object.freeze({ family: 0, familyVersion: 2, pressureGain: 0.1 }),
  f0v3: Object.freeze({ family: 0, familyVersion: 3, pressureGain: 0.1 }),
  f0v4: Object.freeze({ family: 0, familyVersion: 4, pressureGain: 0.1 }),
  f0v5: Object.freeze({ family: 0, familyVersion: 5, pressureGain: 0.1 }),
  f0v6: Object.freeze({ family: 0, familyVersion: 6, pressureGain: 0.1 }),
  f3v0: Object.freeze({ family: 3, familyVersion: 0, pressureGain: 0.1 }),
  f3v3: Object.freeze({ family: 3, familyVersion: 3, pressureGain: 0.1 }),
  f3v6: Object.freeze({ family: 3, familyVersion: 6, pressureGain: 0.125 }),
  f5v0: Object.freeze({ family: 5, familyVersion: 0, pressureGain: 0.1 }),
  f5v1: Object.freeze({ family: 5, familyVersion: 1, pressureGain: 0.1 }),
  f5v2: Object.freeze({ family: 5, familyVersion: 2, pressureGain: 0.125 }),
  f5v3: Object.freeze({ family: 5, familyVersion: 3, pressureGain: 0.125 }),
} as const);
function limits(options: PhilipsSignalLimits) {
  return {
    maxSamples: importInteger(options.maxSamples ?? 65535, 1, 65535),
    maxDecodedBytes: importInteger(
      options.maxDecodedBytes ?? 1048576,
      1,
      8388608,
    ),
  };
}
/** Internal common native/card admission;explicit pins may narrow but never contradict the selected format. */
export function signalOptions<
  Input,
  const K extends PhilipsSignalKind,
  const P extends PhilipsSignalProfile,
  const S extends PhilipsPrs1Selector,
>(kind: K, profile: P, input: PhilipsSignalDeviceOptions<Input, S>) {
  if (
    (kind !== "waveform" && kind !== "oximetry") ||
    !Object.hasOwn(philipsSignalProfiles, profile)
  )
    throw new HealthImportError("input");
  limits(input);
  const spec = philipsSignalProfiles[profile],
    expected = prs1Selector(input.expected),
    required = {
      headerType: 1 as const,
      extension: kind === "waveform" ? 5 : 6,
      family: spec.family,
      familyVersion: spec.familyVersion,
    };
  for (const [key, value] of Object.entries(required))
    if (
      Object.hasOwn(expected, key) &&
      expected[key as keyof PhilipsPrs1Selector] !== value
    )
      throw new HealthImportError("input");
  const options = {
    ...input,
    source: createSource(input.source),
    expected: { ...expected, ...required } as PhilipsSignalPins<K, P, S>,
  };
  if (options.source.transport !== "file" || typeof options.open !== "function")
    throw new HealthImportError("input");
  return options;
}
function layout(
  kind: PhilipsSignalKind,
  profile: PhilipsSignalProfile,
  h: PhilipsPrs1Header,
  bytes: number,
  o: ReturnType<typeof limits>,
): PhilipsSignalCoverage {
  const spec = philipsSignalProfiles[profile];
  if (
    h.headerType !== 1 ||
    h.extension !== (kind === "waveform" ? 5 : 6) ||
    h.family !== spec.family ||
    h.familyVersion !== spec.familyVersion
  )
    throw new HealthImportError("unsupported");
  const interval = h.interval,
    signals = interval.signals;
  if (
    (kind === "oximetry"
      ? signals.length !== 2
      : signals.length !== 1 && signals.length !== 2) ||
    interval.trailingByte !== 0 ||
    !interval.count ||
    !interval.seconds
  )
    throw new HealthImportError("unsupported");
  let bytesPerInterval = 0;
  for (let i = 0; i < signals.length; i++) {
    const s = signals[i];
    if (
      s.kind !== i ||
      !s.samplesPerInterval ||
      (h.fileVersion === 3 && s.sampleBitsHint !== 8) ||
      (kind === "oximetry" && s.samplesPerInterval !== 1)
    )
      throw new HealthImportError("unsupported");
    bytesPerInterval += s.samplesPerInterval;
  }
  const expectedPayloadBytes = bytesPerInterval * interval.count;
  if (bytes > expectedPayloadBytes) throw new HealthImportError("format");
  const completeIntervals = Math.floor(bytes / bytesPerInterval),
    partialIntervalBytes = bytes % bytesPerInterval;
  const partialSamples = (channel: number) => {
    let start = 0;
    for (let i = 0; i < channel; i++) start += signals[i].samplesPerInterval;
    return Math.min(
      signals[channel].samplesPerInterval,
      Math.max(0, partialIntervalBytes - start),
    );
  };
  // Digital+Float64 values;oximetry presence masks and SpO2-only out-of-range mask.
  const oxygenSamples =
    kind === "oximetry" ? completeIntervals + partialSamples(1) : 0;
  const decodedArrayBytes =
    bytes * (kind === "oximetry" ? 10 : 9) + oxygenSamples;
  if (bytes > o.maxSamples || decodedArrayBytes > o.maxDecodedBytes)
    throw new HealthImportError("capacity");
  return Object.freeze({
    payloadBytes: bytes,
    bytesPerInterval,
    declaredIntervals: interval.count,
    expectedPayloadBytes,
    completeIntervals,
    partialIntervalBytes,
    whollyAbsentIntervals:
      interval.count - completeIntervals - (partialIntervalBytes ? 1 : 0),
    state: bytes === expectedPayloadBytes ? "complete" : "short",
    nominalDurationSeconds: interval.nominalDurationSeconds,
    decodedArrayBytes,
  });
}
/** Only called on the canonical parser's just-checked chunk,inside its owned operation;no caller-supplied verified flag is trusted. */
function decode<K extends PhilipsSignalKind, P extends PhilipsSignalProfile>(
  kind: K,
  profile: P,
  chunk: PhilipsPrs1Chunk,
  o: ReturnType<typeof limits>,
): PhilipsSignalBatch<K, P> {
  const coverage = layout(kind, profile, chunk.header, chunk.payload.length, o);
  const h = chunk.header;
  if (h.headerType !== 1) throw new HealthImportError("unsupported");
  const spec = philipsSignalProfiles[profile],
    interval = h.interval;
  let offset = 0;
  const series = interval.signals.map((descriptor, channelIndex) => {
    const width = descriptor.samplesPerInterval,
      partial = Math.min(
        width,
        Math.max(0, coverage.partialIntervalBytes - offset),
      ),
      n = coverage.completeIntervals * width + partial;
    const role =
      kind === "waveform"
        ? channelIndex === 0
          ? "flow"
          : "maskPressure"
        : channelIndex === 0
          ? "pulse"
          : "oxygenSaturation";
    const digital = role === "flow" ? new Int8Array(n) : new Uint8Array(n),
      values = new Float64Array(n);
    const present = kind === "oximetry" ? new Uint8Array(n) : null,
      outsideExpectedRange =
        role === "oxygenSaturation" ? new Uint8Array(n) : null;
    const gain = role === "maskPressure" ? spec.pressureGain : 1;
    const unit =
      role === "flow"
        ? "L/min"
        : role === "maskPressure"
          ? "cmH2O"
          : role === "pulse"
            ? "bpm"
            : "%";
    // Walk native channel blocks directly:no per-sample division/modulo,temporary slices or padded declared intervals.
    let i = 0;
    for (
      let start = offset;
      start < chunk.payload.length;
      start += coverage.bytesPerInterval
    ) {
      const end = Math.min(start + width, chunk.payload.length);
      for (let at = start; at < end; at++, i++) {
        digital[i] = chunk.payload[at]; // Typed Int8 assignment supplies exact two's-complement flow.
        const value = digital[i],
          available = kind !== "oximetry" || value < 254;
        values[i] = available ? value * gain : NaN;
        if (present) present[i] = available ? 1 : 0;
        if (outsideExpectedRange)
          outsideExpectedRange[i] = available && value > 100 ? 1 : 0;
      }
    }
    const result = Object.freeze({
      role,
      channelIndex,
      descriptor,
      digital,
      values,
      unit,
      gain,
      offset: 0 as const,
      present,
      outsideExpectedRange,
      timing: Object.freeze({
        basis: "header-interval-declaration" as const,
        originRawSeconds: h.timestampSeconds,
        intervalSeconds: interval.seconds,
        samplesPerInterval: width,
        nominalSampleRateHz: width / interval.seconds,
        nominalSecondsPerSample: interval.seconds / width,
        observedSamples: n,
        declaredSamples: interval.count * width,
        verifiedElapsedSeconds: null,
      }),
      layout: Object.freeze({
        bytesPerInterval: coverage.bytesPerInterval,
        offsetInInterval: offset,
        bytesPerChannelInterval: width,
      }),
    });
    offset += width;
    return result;
  });
  const channels =
    kind === "waveform"
      ? { flow: series[0], maskPressure: series[1] ?? null }
      : { pulse: series[0], oxygenSaturation: series[1] };
  return Object.freeze({
    kind: "philips-prs1-signals",
    format: kind,
    profile,
    coverage,
    channels: Object.freeze(channels),
  }) as unknown as PhilipsSignalBatch<K, P>;
}
/** Native finite checked waveform/oximetry cursor. Exact profile/extension/header pins;no coalescing,clinical inference or timestamp repair.
 * Setup validates the first header/layout/budgets only. Demand verifies CRC,then deinterleaves/calibrates one chunk within the same owned operation.
 */
export function connectPhilipsSignals<
  Input,
  const K extends PhilipsSignalKind,
  const P extends PhilipsSignalProfile,
  const S extends PhilipsPrs1Selector = {},
>(
  kind: K,
  profile: P,
  input: Input,
  inputOptions: PhilipsSignalDeviceOptions<Input, S>,
  signal: AbortSignal,
): PhilipsSignalConnection<K, P, S> {
  const options = signalOptions(kind, profile, inputOptions),
    o = limits(options);
  return ownedPrs1Connection(
    input,
    options,
    signal,
    (r): PhilipsSignalReading<K, P, S> => ({
      ...r,
      signals: r.chunk ? decode(kind, profile, r.chunk, o) : null,
    }),
    (m) => {
      const h = m.firstHeader;
      if (h)
        layout(
          kind,
          profile,
          h,
          h.blockBytes - h.headerBytes - (h.fileVersion === 2 ? 2 : 4),
          o,
        );
    },
  );
}
type SignalRoute<
  K extends PhilipsSignalKind,
  P extends PhilipsSignalProfile,
  S extends PhilipsPrs1Selector,
  D,
> = PullRoute<
  PhilipsSignalConnection<K, P, S>,
  PhilipsSignalReading<K, P, S>
> & { readonly select: (r: PhilipsSignalReading<K, P, S>) => D };
type SignalRoutes<
  K extends PhilipsSignalKind,
  P extends PhilipsSignalProfile,
  S extends PhilipsPrs1Selector,
> = {
  readonly profile: SignalRoute<K, P, S, PhilipsSignalBatch<K, P> | null>;
} & (K extends "waveform"
  ? {
      readonly respiration: SignalRoute<K, P, S, PhilipsFlowSeries | null>;
      readonly pressure: SignalRoute<K, P, S, PhilipsPressureSeries | null>;
    }
  : {
      readonly heartRate: SignalRoute<K, P, S, PhilipsPulseSeries | null>;
      readonly oxygenSaturation: SignalRoute<
        K,
        P,
        S,
        PhilipsOxygenSeries | null
      >;
    });
/** Few-line common getters over one cursor. Waveform:getRespiration/getPressure;oximetry:getHeartRate/getOxygenSaturation.
 * Every native reading includes all peer channels and the complete checked original chunk. A second getter advances the file;it is not a replay.
 * Profile returns every decoded channel;use it to consume peers together. One-channel flow has null maskPressure,not an invented zero series.
 */
export function philipsSignalsDevice<
  Input = undefined,
  const K extends PhilipsSignalKind = PhilipsSignalKind,
  const P extends PhilipsSignalProfile = PhilipsSignalProfile,
  const S extends PhilipsPrs1Selector = {},
>(
  kind: K,
  profile: P,
  inputOptions: PhilipsSignalDeviceOptions<Input, S>,
): PullDeviceDefinition<
  Input,
  PhilipsSignalConnection<K, P, S>,
  PhilipsSignalReading<K, P, S>,
  SignalRoutes<K, P, S>
> {
  const options = signalOptions(kind, profile, inputOptions);
  const read = (c: PhilipsSignalConnection<K, P, S>) => c.read();
  const select = (key: string) => (r: PhilipsSignalReading<K, P, S>) =>
    r.signals
      ? (r.signals.channels as unknown as Record<string, unknown>)[key]
      : null;
  const routes = {
    profile: { read, select: (r: PhilipsSignalReading<K, P, S>) => r.signals },
    ...(kind === "waveform"
      ? {
          respiration: { read, select: select("flow") },
          pressure: { read, select: select("maskPressure") },
        }
      : {
          heartRate: { read, select: select("pulse") },
          oxygenSaturation: { read, select: select("oxygenSaturation") },
        }),
  } as unknown as SignalRoutes<K, P, S>;
  return pullDevice({
    id: `philips-prs1:${profile}:${kind}`,
    transport: "file",
    connect: (input, signal) =>
      connectPhilipsSignals(kind, profile, input, options, signal),
    routes,
    isDone: (r) => r.done,
  });
}
