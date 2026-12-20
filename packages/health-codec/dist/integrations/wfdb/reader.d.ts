import type { WfdbInput, WfdbLimits, WfdbRecording } from "./types.js";
/** Explicit range sources only. Multi-segment outputs stay partitioned, preserving each segment's native layout/calibration rather than silently remapping/resampling. */
export declare function openWfdb(input: WfdbInput, options?: WfdbLimits): Promise<WfdbRecording>;
