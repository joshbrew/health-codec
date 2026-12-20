import { createSource } from "../../core/index.js";
import { pullDevice } from "../../api/pull.js";
import { connectRda } from "./session.js";
import { rdaMarkerEvents } from "./signals.js";
import type {
  RdaOptions,
  RdaConnection,
  RdaReading,
  RdaFormat,
} from "./types.js";

/** Typed getEeg/getEvents and streams use one exclusive passive RDA reader of the selected format.
 * EEG retains ALL configured Recorder channels (including auxiliary channels), native resolution,
 * markers and block evidence. No filtering, channel-type inference, UTC or lost-sample repair is applied.
 * .api.connection() exposes native read/metadata/stats/close; trusted setup cannot be retargeted by clients. */
export function brainProductsDevice<const F extends RdaFormat = "float32">(
  options: Omit<RdaOptions<F>, "signal"> & { readonly format?: F },
) {
  const pinned = { ...options, source: createSource(options.source) };
  const read = (connection: RdaConnection<F>) => connection.read();
  return pullDevice({
    id: `brainproducts:rda-${options.format ?? "float32"}`,
    transport: "rda-tcp",
    connect: (_input: Record<string, never>, signal: AbortSignal) =>
      // Omit's mapped type loses the conditional format requirement for generic F; the public input keeps it.
      connectRda<F>({ ...pinned, signal } as RdaOptions<F>),
    routes: {
      eeg: {
        read,
        select: (reading: RdaReading<F>) =>
          reading.packet.kind === "data" ? reading.packet : undefined,
      },
      events: {
        read,
        select: (reading: RdaReading<F>) =>
          reading.packet.kind === "data" && reading.packet.markers.length
            ? rdaMarkerEvents(reading)
            : undefined,
      },
    },
  });
}
