import { type ViatomOptions, type ViatomConnection, type ViatomFrame, type ViatomFamily, type ViatomConfig, type ViatomLive } from "./types.js";
/** Explicit read commands and opt-in T8520 file-sync preparation. No clock/alarm writes or background polling. */
export declare function createViatom<const F extends ViatomFamily>(input: ViatomOptions & {
    family: F;
}): ViatomConnection<F>;
type DemandConnection<F extends ViatomFamily, C, P> = Omit<ViatomConnection<F>, "getConfig"> & (F extends "oxy2" ? {
    getConfig(): Promise<C>;
} : unknown) & ([P] extends [never] ? unknown : {
    getParameters(): Promise<{
        readonly data: P;
        readonly frame: ViatomFrame & {
            readonly family: F;
            readonly command: 2;
        };
        readonly source: ViatomOptions["source"];
    }>;
});
/** Internal selected payload bindings on one canonical demand/file/ownership session.
 * Public generic client keeps its existing config contract;device folders supply source-specific readonly codecs. */
export declare function createViatomDemandSession<const F extends ViatomFamily, C = ViatomConfig, P = never>(input: ViatomOptions & {
    family: F;
}, bindings?: {
    readonly configuration?: (bytes: Uint8Array) => C;
    readonly parameters?: (bytes: Uint8Array) => P;
    readonly live?: (family: ViatomFamily, command: number, bytes: Uint8Array) => ViatomLive;
}): DemandConnection<F, C, P>;
export {};
