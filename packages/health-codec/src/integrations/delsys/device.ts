import { pullDevice } from "../../api/pull.js";
import type { PullDeviceDefinition, PullRoute } from "../../api/pull.js";
import { healthGetters } from "../../api/types.js";
import type { HealthMetric } from "../../api/types.js";
import { TrignoError, trignoPorts } from "./protocol.js";
import type { TrignoPort } from "./protocol.js";
import type {
  TrignoConnection,
  TrignoBatch,
  TrignoPortDescriptor,
} from "./types.js";
export type TrignoMetricMapping = Partial<Record<HealthMetric, TrignoPort>>;
export type TrignoPortBatch<Port extends TrignoPort> = Omit<
  TrignoBatch,
  "port" | "portDescriptor"
> & {
  readonly port: Port;
  readonly portDescriptor: TrignoPortDescriptor & { readonly port: Port };
};
type Routes<
  Mapping extends TrignoMetricMapping,
  Connection extends TrignoConnection,
> = {
  [K in keyof Mapping]: PullRoute<Connection, TrignoBatch> & {
    select: (
      reading: TrignoBatch,
    ) => TrignoPortBatch<Extract<Mapping[K], TrignoPort>>;
  };
};
/** One explicit metric per owned native port. Two independent ports can be read concurrently with one shared base START/STOP.
 * Each port can contain mixed signals;all columns/raw bytes remain available and no port is automatically labelled as a physiological modality. */
export function trignoDevice<
  const Mapping extends TrignoMetricMapping,
  Input,
  Connection extends TrignoConnection,
>(
  mapping: Mapping,
  connect: (
    input: Input,
    signal: AbortSignal,
  ) => Connection | Promise<Connection>,
): PullDeviceDefinition<
  Input,
  Connection,
  TrignoBatch,
  Routes<Mapping, Connection>
> {
  const entries = Object.entries(mapping);
  if (
    !entries.length ||
    entries.some(
      ([metric, port]) =>
        !Object.hasOwn(healthGetters, metric) ||
        !Object.hasOwn(trignoPorts, port),
    ) ||
    new Set(entries.map(([, port]) => port)).size !== entries.length
  )
    throw new TrignoError("input");
  const routes = Object.fromEntries(
    entries.map(([metric, port]) => [
      metric,
      {
        readerKey: port,
        read: (connection: Connection) => connection.read(port),
        select: (reading: TrignoBatch) => {
          if (reading.port !== port) throw new TrignoError("protocol");
          return reading;
        },
      },
    ]),
  );
  return pullDevice({
    id: "delsys-trigno",
    transport: "tcp",
    connect,
    routes,
    validate: async (connection) => {
      const ready = await connection.ready;
      for (const [, port] of entries)
        if (!ready.ports.some((p) => p.port === port))
          throw new TrignoError("input");
    },
  }) as PullDeviceDefinition<
    Input,
    Connection,
    TrignoBatch,
    Routes<Mapping, Connection>
  >;
}
