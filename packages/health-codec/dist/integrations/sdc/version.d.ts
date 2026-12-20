import { type SdcDecoded, type SdcObservation, type SdcVersionGroup } from "./types.js";
/** Report-order observations,not an MDIB cache or proof of lossless acquisition. Version jumps can be legal when subscriptions are selective. */
export declare class SdcVersionTracker {
    #private;
    get current(): SdcVersionGroup | null;
    get baselineRequired(): boolean;
    reset(): void;
    observe(decoded: SdcDecoded): SdcObservation;
}
