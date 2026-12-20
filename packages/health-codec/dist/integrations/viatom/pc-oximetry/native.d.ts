import type { PcOximetryOptions, PcOximetryConnection, PcOximetryConfiguration } from "./types.js";
export declare function snapshotPcOximetry<P extends string, N extends string, F extends string>(input: PcOximetryOptions<P, N>, configuration: PcOximetryConfiguration<P, N, F>): PcOximetryOptions<P, N>;
/** INFO/serial-only setup by default;explicit stream controls follow identity checks. One bounded passive queue,
 * shared request ownership and clean lifecycle. Heartbeat timer is explicit opt-in;no native SDK or clock writes.
 */
export declare function createPcOximetry<P extends string, N extends string, F extends string>(input: PcOximetryOptions<P, N>, configuration: PcOximetryConfiguration<P, N, F>): PcOximetryConnection<P, N, F>;
