import type { ViatomAutomaticOptions, ViatomAutomaticConnection, ViatomAutomaticPolicy, ViatomAutomaticHooks } from "./types.js";
/** Internal shared automatic Oxy engine. Device folders own independently audited profile/model/GATT selections. */
export declare function snapshotViatomAutomatic<P extends string, N extends string, I extends number, F extends "oxy-s3" | "oxy-s2" | "oxy-si" | "oxy2">(input: ViatomAutomaticOptions<P, N>, policy: ViatomAutomaticPolicy<P, N, I, F>): ViatomAutomaticOptions<P, N>;
/** Selected plaintext E1 identity plus bounded automatic17/18/19/20 feeds.
 * No SDK/auth/clock/file/measurement writes,implicit polling,heartbeat or backend installation.
 */
export declare function createViatomAutomatic<P extends string, N extends string, I extends number, F extends "oxy-s3" | "oxy-s2" | "oxy-si" | "oxy2">(input: ViatomAutomaticOptions<P, N>, policy: ViatomAutomaticPolicy<P, N, I, F>, hooks?: ViatomAutomaticHooks<F>): ViatomAutomaticConnection<P, N, I, F>;
