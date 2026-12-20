import {
  edfDevice,
  type EdfDeviceOptions,
  type EdfMapping,
  type EdfMetric,
  type EdfReading,
  type EdfWaveform,
  type EdfConnection,
} from "../../files/edf-device.js";
import type { EdfHeader, EdfRecord, EdfSignalBlock } from "../../files/edf.js";
import type { HealthPayload } from "../../api/types.js";
/** The runtime format pin guarantees signed16 EDF counts, never signed24 BDF. */
export type NexusHeader = Omit<EdfHeader, "format"> & {
  readonly format: "edf";
};
export type NexusRecord = Omit<EdfRecord, "signals"> & {
  readonly signals: readonly (Omit<EdfSignalBlock, "digital"> & {
    readonly digital: Int16Array;
  })[];
};
export type NexusReading = Omit<EdfReading, "header" | "record"> & {
  readonly header: NexusHeader;
  readonly record: NexusRecord | null;
};
export type NexusWaveform<M extends EdfMetric = EdfMetric> = Omit<
  EdfWaveform<M>,
  "channels"
> & {
  readonly channels: readonly (Omit<
    EdfWaveform<M>["channels"][number],
    "digital"
  > & { readonly digital: Int16Array })[];
};
export interface NexusConnection extends Omit<
  EdfConnection,
  "metadata" | "read"
> {
  metadata(): NexusHeader;
  read(): Promise<NexusReading>;
}
type Data<D> = D extends EdfWaveform<infer M> ? NexusWaveform<M> : D;
type Result<F> = F extends (
  ...a: infer A
) => Promise<HealthPayload<infer D, unknown, infer S>>
  ? (...a: A) => Promise<HealthPayload<Data<D>, NexusReading, S>>
  : F extends (
        ...a: infer A
      ) => AsyncGenerator<HealthPayload<infer D, unknown, infer S>>
    ? (...a: A) => AsyncGenerator<HealthPayload<Data<D>, NexusReading, S>>
    : F;
type Base<Input, M extends EdfMapping, E extends boolean> = ReturnType<
  typeof edfDevice<Input, M, E>
>;
export type NexusDevice<Input, M extends EdfMapping, E extends boolean> = {
  readonly [K in keyof Base<Input, M, E>]: K extends "streams"
    ? {
        readonly [P in keyof Base<Input, M, E>[K]]: Result<
          Base<Input, M, E>[K][P]
        >;
      }
    : K extends "api"
      ? Omit<Base<Input, M, E>["api"], "connection"> & {
          connection(): NexusConnection;
        }
      : K extends "setup"
        ? Base<Input, M, E>[K] extends (...a: infer A) => unknown
          ? (
              ...a: A
            ) => Promise<{
              readonly status: "ready";
              readonly session: NexusConnection;
            }>
          : never
        : Result<Base<Input, M, E>[K]>;
};
/** BioTrace+ EDF/EDF+ exports through the shared standard reader. Exact channel labels/units and export processing stay visible.
 * The host supplies the file; no claim of automatic hardware identification or live NeXus acquisition. BDF is excluded from this vendor route. */
export function nexusEdfDevice<
  Input,
  const M extends EdfMapping,
  const E extends boolean = false,
>(
  mapping: M,
  options: Omit<EdfDeviceOptions<Input, E>, "format" | "id">,
): NexusDevice<Input, M, E> {
  return edfDevice(mapping, {
    ...options,
    format: "edf",
    id: "nexus:biotrace-edf",
  }) as unknown as NexusDevice<Input, M, E>;
}
