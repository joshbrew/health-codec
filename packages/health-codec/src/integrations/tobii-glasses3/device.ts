import { createSource } from "../../core/index.js";
import {
  callbackDevice,
  type CallbackDeviceDefinition,
  type LocalCallbacks,
  type LocalRoute,
} from "../../api/callback.js";
import type { HealthEventBatch } from "../../api/types.js";
import { connectGlasses3 } from "./client.js";
import { g3Text } from "./wire.js";
import {
  Glasses3Error,
  type Glasses3Metric,
  type Glasses3DeviceConfig,
  type Glasses3Connection,
  type Glasses3Reading,
  type Glasses3Metadata,
  type Glasses3Signal,
  type Glasses3Subscription,
  type Glasses3GazeData,
  type Glasses3ImuData,
  type Glasses3EventData,
  type Glasses3SyncData,
  type Glasses3Vector3,
} from "./types.js";
const allMetrics = [
  "gaze",
  "pupil",
  "accelerometer",
  "gyroscope",
  "magnetometer",
  "events",
] as const;
type Shared = Pick<
  Glasses3Reading,
  "source" | "sequence" | "timestamp" | "clockId" | "metadata"
>;
export type Glasses3Gaze = Shared & Glasses3GazeData;
export type Glasses3Pupil = Shared & {
  readonly left: number | null | undefined;
  readonly right: number | null | undefined;
  readonly unit: "unknown";
};
export type Glasses3Motion<
  M extends "accelerometer" | "gyroscope" | "magnetometer",
> = Shared & {
  readonly kind: M;
  readonly values: Glasses3Vector3 | null;
  readonly unit: "unknown";
  readonly coordinateFrame: "native-unmodified";
};
type Data<M> = M extends "gaze"
  ? Glasses3Gaze
  : M extends "pupil"
    ? Glasses3Pupil
    : M extends "events"
      ? HealthEventBatch<Glasses3Reading>
      : M extends "accelerometer" | "gyroscope" | "magnetometer"
        ? Glasses3Motion<M>
        : never;
export type Glasses3Routes<M extends readonly Glasses3Metric[]> = {
  readonly [K in M[number]]: LocalRoute<Glasses3Connection, Glasses3Reading> & {
    select(r: Glasses3Reading): Data<K> | undefined;
  };
};
/** Explicit device setup and familiar typed getters. Only the selected getter's native signals and5s keepalive run.
 * Gaze/pupil share a source;each getter reads a new native signal. Raw retains all eyes/axes/extensions and original timestamps.
 * Full typed native RPC/recording/network/WebRTC controls live at .api.connection().client;none run implicitly. */
export function glasses3Device<
  const M extends readonly Glasses3Metric[] = typeof allMetrics,
>(
  input: Glasses3DeviceConfig & { readonly metrics?: M },
): CallbackDeviceDefinition<
  Record<string, never>,
  Glasses3Connection,
  Glasses3Reading,
  Glasses3Routes<M>
> {
  const config = { ...input, source: createSource(input.source) },
    metrics = Array.from(config.metrics ?? allMetrics);
  g3Text(config.serial);
  if (config.expectedFirmware !== undefined) g3Text(config.expectedFirmware);
  if (
    !metrics.length ||
    metrics.length > allMetrics.length ||
    new Set(metrics).size !== metrics.length ||
    metrics.some((m) => !allMetrics.includes(m))
  )
    throw new Glasses3Error("input");
  const shared = (r: Glasses3Reading): Shared => ({
    source: r.source,
    sequence: r.sequence,
    timestamp: r.timestamp,
    clockId: r.clockId,
    metadata: r.metadata,
  });
  const routes: Record<
    string,
    LocalRoute<Glasses3Connection, Glasses3Reading>
  > = {};
  for (const metric of metrics)
    routes[metric] = {
      start: (c) =>
        c.start(
          metric === "gaze" || metric === "pupil"
            ? "gaze"
            : metric === "events"
              ? "events"
              : "imu",
        ),
      stop: (c) => c.stop(),
      select: (r) => {
        if (metric === "gaze" || metric === "pupil") {
          if (r.kind !== "gaze") return;
          const data = r.native.body[1] as unknown as Glasses3GazeData;
          return metric === "gaze"
            ? { ...data, ...shared(r) }
            : {
                ...shared(r),
                left:
                  data.eyeleft === null ? null : data.eyeleft?.pupildiameter,
                right:
                  data.eyeright === null ? null : data.eyeright?.pupildiameter,
                unit: "unknown",
              };
        }
        if (metric === "events") {
          if (r.kind !== "event" && r.kind !== "sync-port") return;
          const data = r.native.body[1] as unknown as
            Glasses3EventData | Glasses3SyncData;
          return {
            data: {
              events: [
                {
                  clock: {
                    kind: "device",
                    value: r.timestamp,
                    unit: "s",
                    clockId: r.clockId,
                  },
                  code: {
                    system:
                      r.kind === "event"
                        ? "Tobii-Glasses3-event"
                        : "Tobii-Glasses3-sync",
                    value:
                      r.kind === "event"
                        ? (data as Glasses3EventData).tag
                        : (data as Glasses3SyncData).value,
                  },
                  ...(r.kind === "sync-port"
                    ? { channel: (data as Glasses3SyncData).direction }
                    : {}),
                },
              ],
            },
            raw: [r],
            done: false,
          } satisfies HealthEventBatch<Glasses3Reading>;
        }
        if (r.kind !== "imu") return;
        const data = r.native.body[1] as unknown as Glasses3ImuData;
        if (data[metric] === undefined) return;
        return {
          ...shared(r),
          kind: metric,
          values: data[metric],
          unit: "unknown",
          coordinateFrame: "native-unmodified",
        };
      },
    };
  return callbackDevice({
    id: "tobii-glasses3",
    transport: "websocket",
    bufferWhileIdle: false,
    maxBufferedReadings: config.maxBufferedReadings,
    maxBufferedBytes: config.maxBufferedBytes,
    retainedBytes: (r) => r.native.text.length * 8 + 4096,
    routes: routes as Glasses3Routes<M>,
    connect: async (
      _input: Record<string, never>,
      callbacks: LocalCallbacks<Glasses3Reading>,
      signal: AbortSignal,
    ) => {
      const client = await connectGlasses3({ ...config, signal });
      try {
        const serial = (await client.get("/system.recording-unit-serial")).data,
          firmware = (await client.get("/system.version")).data,
          frequency = (await client.get("/settings.gaze-frequency")).data;
        if (
          serial !== config.serial ||
          typeof firmware !== "string" ||
          (config.expectedFirmware !== undefined &&
            firmware !== config.expectedFirmware) ||
          !Number.isFinite(frequency) ||
          frequency <= 0
        )
          throw new Glasses3Error("identity");
        const metadata: Glasses3Metadata = Object.freeze({
          serial,
          firmware,
          configuredGazeFrequencyHz: frequency,
          clock: "native-rudimentary-seconds-no-utc",
          coordinateFrame: "native-unmodified",
        });
        let lastCloseResult: { readonly forced: boolean } | undefined;
        let sequence = 0,
          subs: Glasses3Subscription<
            keyof import("./api-types.js").Glasses3Signals
          >[] = [],
          timer: ReturnType<typeof setTimeout> | undefined,
          active = false,
          closed = false,
          starting = false;
        const failure = (e: unknown) => callbacks.fail(e),
          detach = client.onFailure(failure),
          clear = () => {
            if (timer) clearTimeout(timer);
            timer = undefined;
          };
        const receive = (native: Glasses3Signal) => {
          const timestamp = native.body[0];
          if (typeof timestamp !== "number") throw new Glasses3Error("format");
          const kind = native.path.slice(
            "/rudimentary:".length,
          ) as Glasses3Reading["kind"];
          return callbacks.push(
            Object.freeze({
              source: config.source,
              sequence: sequence++,
              timestamp,
              clockId: `glasses3:${encodeURIComponent(config.serial)}:${config.source.connectionId}:rudimentary`,
              kind,
              native,
              metadata,
            }) as Glasses3Reading,
          );
        };
        const keep = async () => {
          if (!active || closed) return;
          const r = await client.call("/rudimentary!keepalive", []);
          if (r.data !== true) throw new Glasses3Error("remote");
          if (active && !closed)
            timer = setTimeout(() => void keep().catch(failure), 5000);
        };
        const c: Glasses3Connection = {
          client,
          metadata,
          get lastCloseResult() {
            return lastCloseResult;
          },
          get closed() {
            return closed || client.closed;
          },
          async start(kind) {
            if (closed || client.closed) throw new Glasses3Error("closed");
            if (active || starting) throw new Glasses3Error("busy");
            starting = true;
            active = true;
            try {
              const paths =
                kind === "events"
                  ? (["/rudimentary:event", "/rudimentary:sync-port"] as const)
                  : kind === "gaze"
                    ? (["/rudimentary:gaze"] as const)
                    : (["/rudimentary:imu"] as const);
              for (const p of paths)
                subs.push(await client.subscribe(p, receive));
              await keep();
            } catch (e) {
              failure(e);
              throw e;
            } finally {
              starting = false;
            }
          },
          async stop() {
            active = false;
            clear();
            const selected = subs;
            subs = [];
            for (const sub of selected) await sub.stop();
          },
          async close() {
            closed = true;
            active = false;
            clear();
            detach();
            subs = [];
            lastCloseResult = await client.close();
          },
        };
        return c;
      } catch (e) {
        await client.close();
        throw e;
      }
    },
  });
}
