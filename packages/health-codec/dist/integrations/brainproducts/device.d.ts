import type { RdaOptions, RdaConnection, RdaReading, RdaFormat } from "./types.js";
/** Typed getEeg/getEvents and streams use one exclusive passive RDA reader of the selected format.
 * EEG retains ALL configured Recorder channels (including auxiliary channels), native resolution,
 * markers and block evidence. No filtering, channel-type inference, UTC or lost-sample repair is applied.
 * .api.connection() exposes native read/metadata/stats/close; trusted setup cannot be retargeted by clients. */
export declare function brainProductsDevice<const F extends RdaFormat = "float32">(options: Omit<RdaOptions<F>, "signal"> & {
    readonly format?: F;
}): import("../../api/pull.js").PullDeviceDefinition<Record<string, never>, RdaConnection<F>, RdaReading<F>, {
    eeg: {
        read: (connection: RdaConnection<F>) => Promise<RdaReading<F>>;
        select: (reading: RdaReading<F>) => import("./types.js").RdaData<F> | undefined;
    };
    events: {
        read: (connection: RdaConnection<F>) => Promise<RdaReading<F>>;
        select: (reading: RdaReading<F>) => readonly import("../../api/types.js").HealthEvent[] | undefined;
    };
}>;
