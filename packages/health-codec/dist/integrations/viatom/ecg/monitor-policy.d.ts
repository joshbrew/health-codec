import type { ViatomMonitorFamily, ViatomMonitorDecodeOptions } from "./monitor-types.js";
/** Internal shared pre-I/O policy validation and snapshot. Packet-specific lead/nibble matching stays in the codec. */
export declare function snapshotMonitorPolicy<F extends ViatomMonitorFamily>(family: F, options?: ViatomMonitorDecodeOptions<F>): ViatomMonitorDecodeOptions<F>;
