import {
  callbackDevice,
  type LocalCallbacks,
  type CallbackDeviceDefinition,
} from "../../api/callback.js";
import type { HealthOperationContext } from "../../api/types.js";
import { connectMendi, validateMendiOptions } from "./client.js";
import { MendiError } from "./types.js";
import type {
  MendiFrame,
  MendiMessageKind,
  MendiSensor,
  MendiImu,
  MendiCalibration,
} from "./types.js";
import type {
  MendiDeviceOptions,
  MendiReading,
  MendiConnection,
} from "./session-types.js";
type FrameMetric =
  "nirs" | "ppg" | "accelerometer" | "gyroscope" | "temperature";
type Metric<N extends readonly MendiMessageKind[]> =
  | "events"
  | ("frame" extends N[number] ? FrameMetric : never)
  | ("adc" extends N[number] ? "power" : never);
const optical = (f: MendiFrame) => ({
  left: { ir: f.ir_l, red: f.red_l, ambient: f.amb_l },
  right: { ir: f.ir_r, red: f.red_r, ambient: f.amb_r },
  pulse: { ir: f.ir_p, red: f.red_p, ambient: f.amb_p },
});
function nirs(r: MendiReading) {
  if (
    r.packet.kind === "frame" &&
    r.packet.present.some((k) => /^(ir|red|amb)_/.test(k))
  )
    return {
      channels: optical(r.packet.value),
      unit: "native-count" as const,
      clock: r.clock,
      encoded: r.packet.present,
    };
}
function ppg(r: MendiReading) {
  if (
    r.packet.kind === "frame" &&
    r.packet.present.some((k) => ["ir_p", "red_p", "amb_p"].includes(k))
  )
    return {
      pulse: optical(r.packet.value).pulse,
      unit: "native-count" as const,
      clock: r.clock,
      encoded: r.packet.present,
    };
}
function accelerometer(r: MendiReading) {
  if (
    r.packet.kind === "frame" &&
    r.packet.present.some((k) => k.startsWith("acc_"))
  )
    return {
      x: r.packet.value.acc_x,
      y: r.packet.value.acc_y,
      z: r.packet.value.acc_z,
      unit: "native-count" as const,
      clock: r.clock,
      encoded: r.packet.present,
    };
}
function gyroscope(r: MendiReading) {
  if (
    r.packet.kind === "frame" &&
    r.packet.present.some((k) => k.startsWith("ang_"))
  )
    return {
      x: r.packet.value.ang_x,
      y: r.packet.value.ang_y,
      z: r.packet.value.ang_z,
      unit: "native-count" as const,
      clock: r.clock,
      encoded: r.packet.present,
    };
}
function temperature(r: MendiReading) {
  if (r.packet.kind === "frame" && r.packet.present.includes("temp"))
    return {
      value: r.packet.value.temp,
      unit: "degC" as const,
      clock: r.clock,
    };
}
function power(r: MendiReading) {
  if (r.packet.kind === "adc" && r.packet.present.length)
    return {
      voltageMv: r.packet.value.voltage,
      charging: r.packet.value.charging,
      usb: r.packet.value.usb,
      clock: r.clock,
      encoded: r.packet.present,
    };
}
const selectors = {
  nirs,
  ppg,
  accelerometer,
  gyroscope,
  temperature,
  power,
  events: (r: MendiReading) => r,
};
type Routes<N extends readonly MendiMessageKind[]> = {
  readonly [K in Metric<N>]: {
    select: (typeof selectors)[K];
    start: (c: MendiConnection) => Promise<void>;
    stop: (c: MendiConnection) => ReturnType<MendiConnection["stop"]>;
  };
};
/** Stable named return type keeps the concrete callback connection and raw reading
 * in emitted declarations instead of expanding mapped types with free parameters. */
export type MendiDeviceDefinition<N extends readonly MendiMessageKind[]> =
  CallbackDeviceDefinition<
    Record<string, never>,
    MendiConnection,
    MendiReading,
    Routes<N>
  > & {
    readonly commands: {
      readonly readMessage: (
        request: { readonly kind: MendiMessageKind },
        context: HealthOperationContext<MendiConnection>,
      ) => ReturnType<MendiConnection["readMessage"]>;
      readonly setOpticalEnabled: (
        request: { readonly enabled: boolean },
        context: HealthOperationContext<MendiConnection>,
      ) => ReturnType<MendiConnection["setOpticalEnabled"]>;
      readonly sensor: (
        request: MendiSensor,
        context: HealthOperationContext<MendiConnection>,
      ) => ReturnType<MendiConnection["sensor"]>;
      readonly imu: (
        request: MendiImu,
        context: HealthOperationContext<MendiConnection>,
      ) => ReturnType<MendiConnection["imu"]>;
      readonly calibration: (
        request: MendiCalibration,
        context: HealthOperationContext<MendiConnection>,
      ) => ReturnType<MendiConnection["calibration"]>;
    };
  };
/** Canonical setup/getters/streams and .api.connection() native tools. Exact getter hints follow the configured notification subset.
 * Construction is inert;start({}) only connects and verifies identity. A getter/stream subscribes,then unsubscribes on return.
 * Raw optical and IMU counts remain uncalibrated. No HbO/HbR,heart-rate or saturation computation is asserted.
 */
export function mendiDevice<
  const N extends readonly MendiMessageKind[] = readonly ["frame"],
>(
  options: Omit<MendiDeviceOptions, "notifications"> & {
    readonly notifications?: N;
  },
): MendiDeviceDefinition<N> {
  const o = validateMendiOptions({ ...options, onReading: () => {} }),
    routes: Record<string, unknown> = {};
  for (const key of [
    "events",
    ...(o.notifications.includes("frame")
      ? ["nirs", "ppg", "accelerometer", "gyroscope", "temperature"]
      : []),
    ...(o.notifications.includes("adc") ? ["power"] : []),
  ] as (keyof typeof selectors)[]) {
    routes[key] = {
      select: selectors[key],
      start: (c: MendiConnection) => c.start(),
      stop: (c: MendiConnection) => c.stop(),
    };
  }
  const base = callbackDevice<
    Record<string, never>,
    MendiConnection,
    MendiReading,
    Routes<N>
  >({
    id: "mendi-v4",
    transport: o.source.transport,
    bufferWhileIdle: false,
    maxBufferedReadings: options.maxBufferedReadings,
    maxBufferedBytes: options.maxBufferedBytes,
    retainedBytes: (r) => r.retainedBytes,
    routes: routes as Routes<N>,
    connect: async (setup, callbacks: LocalCallbacks<MendiReading>, signal) => {
      if (
        !setup ||
        typeof setup !== "object" ||
        ![Object.prototype, null].includes(Object.getPrototypeOf(setup)) ||
        Reflect.ownKeys(setup).length
      )
        throw new MendiError("ownership");
      return connectMendi({
        ...o,
        signal,
        onReading: callbacks.push,
        onError: callbacks.fail,
      });
    },
  });
  const invoke = async <T>(
    context: HealthOperationContext<MendiConnection>,
    fn: () => Promise<T>,
  ) => {
    if (context.signal.aborted) throw new MendiError("aborted");
    const abort = () => {
      void context.session.close();
    };
    context.signal.addEventListener("abort", abort, { once: true });
    try {
      return await fn();
    } finally {
      context.signal.removeEventListener("abort", abort);
    }
  };
  const single = (input: unknown, key: string) => {
    if (
      !input ||
      typeof input !== "object" ||
      Reflect.ownKeys(input).length !== 1
    )
      throw new MendiError("input");
    const descriptor = Object.getOwnPropertyDescriptor(input, key);
    if (!descriptor || !("value" in descriptor)) throw new MendiError("input");
    return descriptor.value;
  };
  return Object.freeze(
    Object.assign({}, base, {
      commands: Object.freeze({
        readMessage: (
          request: { readonly kind: MendiMessageKind },
          context: HealthOperationContext<MendiConnection>,
        ) =>
          invoke(context, () =>
            context.session.readMessage(
              single(request, "kind") as MendiMessageKind,
            ),
          ),
        setOpticalEnabled: (
          request: { readonly enabled: boolean },
          context: HealthOperationContext<MendiConnection>,
        ) =>
          invoke(context, () =>
            context.session.setOpticalEnabled(single(request, "enabled")),
          ),
        sensor: (
          request: MendiSensor,
          context: HealthOperationContext<MendiConnection>,
        ) => invoke(context, () => context.session.sensor(request)),
        imu: (
          request: MendiImu,
          context: HealthOperationContext<MendiConnection>,
        ) => invoke(context, () => context.session.imu(request)),
        calibration: (
          request: MendiCalibration,
          context: HealthOperationContext<MendiConnection>,
        ) => invoke(context, () => context.session.calibration(request)),
      }),
    }),
  ) as MendiDeviceDefinition<N>;
}
