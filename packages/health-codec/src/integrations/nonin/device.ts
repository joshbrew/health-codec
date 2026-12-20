import { pullDevice, type PullDeviceDefinition } from "../../api/pull.js";
import {
  NoninError,
  type NoninFormat,
  type NoninOptions,
  type NoninBatch,
  type NoninConnection,
  type NoninPacket,
  type NoninWavePacket,
} from "./types.js";
import { connectNonin } from "./client.js";
type Setup = Partial<Pick<NoninOptions, "source" | "openPort">>;
type BaseRoute<
  F extends NoninFormat,
  K extends "pulseRate" | "oxygenSaturation",
> = {
  read: (connection: NoninConnection<F>) => Promise<NoninBatch<F>>;
  select: (batch: NoninBatch<F>) => NoninPacket<F>[K];
};
type Routes<F extends NoninFormat> = {
  heartRate: BaseRoute<F, "pulseRate">;
  oxygenSaturation: BaseRoute<F, "oxygenSaturation">;
} & (F extends 2 | 7
  ? {
      ppg: {
        read: (connection: NoninConnection<F>) => Promise<NoninBatch<F>>;
        select: (batch: NoninBatch<F>) => NoninWavePacket<F>["ppg"];
      };
    }
  : {});
/** Familiar getters with every native average preserved in data, and the complete source/packet/quality in raw.
 * Format1 deliberately has no getPpg. Each getter consumes the next packet; read once via .api.connection().read() to correlate families in the same packet.
 * Setup cannot retarget host-pinned identity/port. Disconnect closes the owned link without sending device controls.
 */
export function noninDevice<const F extends NoninFormat>(
  format: F,
  input: Partial<Omit<NoninOptions<F>, "format" | "signal">> = {},
): PullDeviceDefinition<Setup, NoninConnection<F>, NoninBatch<F>, Routes<F>> {
  if (![1, 2, 7].includes(format)) throw new NoninError("input");
  const options = {
    ...input,
    ...(input.source ? { source: { ...input.source } } : {}),
  };
  const read = (c: NoninConnection<F>) => c.read();
  const routes = {
    heartRate: { read, select: (b: NoninBatch<F>) => b.packet.pulseRate },
    oxygenSaturation: {
      read,
      select: (b: NoninBatch<F>) => b.packet.oxygenSaturation,
    },
    ...(format !== 1
      ? {
          ppg: {
            read,
            select: (b: NoninBatch<F>) =>
              (b.packet as NoninWavePacket<2 | 7>).ppg,
          },
        }
      : {}),
  } as Routes<F>;
  return pullDevice<Setup, NoninConnection<F>, NoninBatch<F>, Routes<F>>({
    id: `nonin:oem3:${format}`,
    transport: "nonin-uart",
    routes,
    connect(values: Setup, signal: AbortSignal) {
      if (
        options.source &&
        values.source &&
        ["targetUserId", "connectionId", "deviceId", "transport"].some(
          (k) =>
            options.source![k as keyof typeof options.source] !==
            values.source![k as keyof typeof values.source],
        )
      )
        throw new NoninError("ownership");
      if (
        options.openPort &&
        values.openPort &&
        options.openPort !== values.openPort
      )
        throw new NoninError("ownership");
      const source = options.source ?? values.source,
        openPort = options.openPort ?? values.openPort;
      if (!source || !openPort) throw new NoninError("input");
      return connectNonin({ ...options, source, openPort, format, signal });
    },
  });
}
