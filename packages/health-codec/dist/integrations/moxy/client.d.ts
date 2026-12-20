import type { MoxyOptions, MoxyConnection, MoxyDeviceOptions } from "./session-types.js";
/** Internal shared by native and common routes. No I/O or backend import. */
export declare function snapshotMoxyOptions(input: MoxyOptions): MoxyOptions;
/** Internal host-pinned common configuration; never invokes option accessors. */
export declare function snapshotMoxyDeviceOptions(channel: number, input: MoxyDeviceOptions): MoxyOptions;
/** Connect an explicitly selected transmitting Rev A converter via an owned host
 * port. No chooser, control writes or native backend loads. Read deadlines cover
 * whole frames across fragments; raw pages and host clocks are never normalized. */
export declare function connectMoxy(input: MoxyOptions): Promise<MoxyConnection>;
