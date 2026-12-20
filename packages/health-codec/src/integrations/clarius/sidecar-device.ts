import { pullDevice, type PullRoute } from "../../api/pull.js";
import { fields } from "./codec.js";
import {
  sidecarOptions,
  sidecarKeys,
  connectClariusSidecar,
} from "./sidecar-reader.js";
import { HealthImportError as E } from "../../files/binary.js";
import type {
  ClariusSidecarDeviceOptions,
  ClariusSidecarInput,
  ClariusSidecarKind,
  ClariusSidecarRecording,
  ClariusSidecarReading,
  ClariusSidecarMap,
  ClariusImuRecord,
} from "./sidecar-types.js";
type Metric<K> = K extends "metadata"
  ? "profile"
  : K extends "imu"
    ? "events" | "accelerometer" | "gyroscope" | "magnetometer"
    : "events";
type Data<K extends ClariusSidecarKind, M> = K extends "imu"
  ? M extends "accelerometer" | "gyroscope" | "magnetometer"
    ? ClariusImuRecord[M]
    : ClariusImuRecord
  : ClariusSidecarMap[K];
type Routes<K extends ClariusSidecarKind, P extends ClariusSidecarInput> = {
  readonly [M in Metric<K>]: PullRoute<
    ClariusSidecarRecording<K, P>,
    ClariusSidecarReading<K>
  > & {
    read(c: ClariusSidecarRecording<K, P>): Promise<ClariusSidecarReading<K>>;
    select(r: ClariusSidecarReading<K>): Data<K, M> | null;
  };
};
/** Native finite file workflow;one getter consumes one record. Use getEvents/native read to
 * retain correlated IMU axes/orientation/temperature in one sample. No cross-getter sample cache.
 * Metadata offers profile;IMU offers events/accelerometer/gyroscope/magnetometer;TGC offers events.
 * Native callbacks,source tools,headers and cleanup receipts remain on .api.connection(). */
export function clariusSidecarDevice<
  Input,
  const K extends ClariusSidecarKind,
  P extends ClariusSidecarInput = ClariusSidecarInput,
>(kind: K, input: ClariusSidecarDeviceOptions<Input, K, P>) {
  const c = fields(input, [
      ...sidecarKeys.filter((k) => k !== "signal"),
      "open",
    ]),
    { open, ...values } = c;
  if (typeof open !== "function") throw new E("input");
  const { signal: _, ...parser } = sidecarOptions(kind, values),
    configuration = { ...parser, open } as ClariusSidecarDeviceOptions<
      Input,
      K,
      P
    >;
  const metrics =
    kind === "metadata"
      ? ["profile"]
      : kind === "imu"
        ? ["events", "accelerometer", "gyroscope", "magnetometer"]
        : ["events"];
  const routes = Object.fromEntries(
    metrics.map((metric) => [
      metric,
      {
        read: (c: ClariusSidecarRecording<K, P>) => c.read(),
        select: (r: ClariusSidecarReading<K>) =>
          !r.record
            ? null
            : kind === "imu" && metric !== "events"
              ? (r.record as ClariusImuRecord)[
                  metric as "accelerometer" | "gyroscope" | "magnetometer"
                ]
              : r.record,
      },
    ]),
  ) as Routes<K, P>;
  return pullDevice<
    Input,
    ClariusSidecarRecording<K, P>,
    ClariusSidecarReading<K>,
    Routes<K, P>
  >({
    id: "clarius-" + kind,
    transport: "file",
    connect: (input, signal) =>
      connectClariusSidecar(kind, input, configuration, signal),
    isDone: (r) => r.done,
    routes,
  });
}
