import { type PullRoute } from "../../../api/pull.js";
import type { EmWaveDeviceOptions, EmWaveConnection, EmWaveReading, EmWaveHrvData, EmWavePulseData } from "./types.js";
/** A raw/common session on the same generic owned-input deadline/abort/late-open/acknowledged-close implementation as file adapters. */
export declare function connectEmWaveSession<Input, P extends boolean>(input: Input, options: EmWaveDeviceOptions<Input, P>, signal: AbortSignal): EmWaveConnection;
/** No filtering,scaling,beat-time synthesis or proprietary coherence/HRV calculation. Both IBI series keep independent native index domains. */
export declare function emWaveHrv(reading: EmWaveReading, ibiUnit: "ms" | null, sampledIbiRateHz: number | null): EmWaveHrvData;
export declare function emWavePulse(reading: EmWaveReading): EmWavePulseData;
type Route<D> = PullRoute<EmWaveConnection, EmWaveReading> & {
    select(r: EmWaveReading): D;
};
export type EmWaveSessionRoutes<P extends boolean> = {
    readonly hrv: Route<EmWaveHrvData>;
} & (P extends true ? {
    readonly ppg: Route<EmWavePulseData>;
} : {});
/** One finite all-field cursor. All native fields remain raw;ppg:true explicitly adds getPpg(),and requires nonnull Pulse at readiness. */
export declare function emWaveSessionDevice<Input, const P extends boolean = false>(options: EmWaveDeviceOptions<Input, P>): import("../../../api/pull.js").PullDeviceDefinition<Input, EmWaveConnection, EmWaveReading, EmWaveSessionRoutes<P>>;
export {};
