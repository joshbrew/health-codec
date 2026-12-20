import type { ViatomEcgLog, ViatomEcgLogProfile, ViatomEcgLogOptions } from "./log-types.js";
/** Original bounded fixed-row native logs. Requires an explicit profile/version and ER1 magic;never guesses cadence,time,units or file integrity. */
export declare function openViatomEcgLog<const P extends ViatomEcgLogProfile>(input: Uint8Array, options: ViatomEcgLogOptions<P> & {
    readonly profile: P;
}): ViatomEcgLog<P>;
