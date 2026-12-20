import { callbackDevice } from "../../api/callback.js";
import type { LocalCallbacks, LocalRoute } from "../../api/callback.js";
import type { LocalBufferOptions } from "../../api/local.js";
import { connectPolar } from "./bluetooth/index.js";
import type {
  PolarConnectionOptions,
  PolarConnection,
  PolarSignalBlock,
  PolarStreamSettings,
  PolarMeasurement,
  PolarPpiBlock,
} from "./bluetooth/index.js";
import {
  metricKeys,
  signalBytes,
  allocationBytes,
  WithoutCallbacks,
} from "../../api/local-utils.js";
export type PolarSetup = WithoutCallbacks<PolarConnectionOptions>;
/** PMD settings are explicit per metric; native advertised settings validate them at stream start. Each read/stream starts/stops one selected measurement.
 * ECG,PPG,motion/scalar clocks/settings and native sample arrays are preserved. Skin temperature uses the common temperature route with explicit native selection.
 */
export type PolarCommonMetric = Exclude<PolarMeasurement, "skinTemperature">;
export type PolarCommonConfig = Partial<{
  [K in PolarCommonMetric]: Omit<PolarStreamSettings, "measurement"> & {
    measurement: K extends "temperature"
      ? "temperature" | "skinTemperature"
      : K;
  };
}>;
export function polarDevice<const Config extends PolarCommonConfig>(
  config: Config,
  bounds: LocalBufferOptions = {},
) {
  const keys = metricKeys(config);
  const selected: Partial<Record<PolarCommonMetric, PolarStreamSettings>> = {
    ...config,
  };
  for (const metric of keys) {
    if (
      ![
        "ecg",
        "ppg",
        "accelerometer",
        "gyroscope",
        "magnetometer",
        "pressure",
        "temperature",
      ].includes(metric)
    )
      throw new TypeError("Unsupported Polar metric");
    const settings = selected[metric as PolarCommonMetric];
    if (
      !settings ||
      (settings.measurement !== metric &&
        !(
          metric === "temperature" && settings.measurement === "skinTemperature"
        ))
    )
      throw new TypeError("Polar metric/settings mismatch");
    selected[metric as PolarCommonMetric] = Object.freeze({ ...settings });
  }
  const routes = Object.fromEntries(
    keys.map((metric) => [
      metric,
      {
        select: (block: PolarSignalBlock) =>
          block.polar.measurement ===
          selected[metric as PolarCommonMetric]!.measurement
            ? block
            : undefined,
        start: (c: PolarConnection) =>
          c.start(selected[metric as PolarCommonMetric]!),
        stop: (c: PolarConnection) =>
          c.stop(selected[metric as PolarCommonMetric]!.measurement),
      },
    ]),
  ) as {
    [K in keyof Config]: LocalRoute<PolarConnection, PolarSignalBlock> & {
      select: (block: PolarSignalBlock) => PolarSignalBlock | undefined;
    };
  };
  return callbackDevice({
    id: "polar-pmd",
    transport: "bluetooth",
    ...bounds,
    bufferWhileIdle: false,
    connect: (
      input: PolarSetup,
      events: LocalCallbacks<PolarSignalBlock>,
      signal: AbortSignal,
    ) =>
      connectPolar({
        ...input,
        signal,
        onBlock: events.push,
        onError: events.fail,
        onDisconnect: () => events.fail(),
      }),
    retainedBytes: signalBytes,
    routes,
  });
}

/** Native PPI HR + pulse intervals via the common heartRate getter/stream. No RR equivalence, uniform sample rate or derived HRV is claimed. Quality flags and unavailable device times remain explicit. */
export function polarPpiDevice(bounds: LocalBufferOptions = {}) {
  return callbackDevice({
    id: "polar-ppi",
    transport: "bluetooth",
    ...bounds,
    bufferWhileIdle: false,
    connect: (
      input: Omit<PolarSetup, "onPpi">,
      events: LocalCallbacks<PolarPpiBlock>,
      signal: AbortSignal,
    ) =>
      connectPolar({
        ...input,
        signal,
        onBlock: () => {},
        onPpi: events.push,
        onError: events.fail,
        onDisconnect: () => events.fail(),
      }),
    retainedBytes: (block: PolarPpiBlock) =>
      allocationBytes(
        [
          block.heartRateBpm.buffer,
          block.intervalMs.buffer,
          block.errorEstimateMs.buffer,
          block.flags.buffer,
          block.blocker.buffer,
          block.skinContactStatus.buffer,
          block.skinContactSupported.buffer,
        ],
        1024 + block.sampleCount * 16,
      ),
    routes: {
      heartRate: {
        select: (block: PolarPpiBlock) => block,
        start: (c: PolarConnection) => c.startPpi(),
        stop: (c: PolarConnection) => c.stopPpi(),
      },
    },
  });
}
