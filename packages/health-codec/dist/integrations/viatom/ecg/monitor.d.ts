import type { ViatomMonitorFamily, ViatomMonitorLive, ViatomMonitorDecodeOptions } from "./monitor-types.js";
/** Codec-only current ER3/Lepod payload boundary. No transport,SDK,background tasks,device controls or stored-file/header guessing.
 * Defaults to raw compressed waveform preservation;explicitly declare the predictor codec and Lepod compression nibble to decode.
 */
export declare function decodeViatomMonitorLive<const F extends ViatomMonitorFamily>(family: F, input: Uint8Array, options?: ViatomMonitorDecodeOptions<F>): ViatomMonitorLive<F>;
