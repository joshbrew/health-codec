import type { ViatomMapping } from "../types.js";
import type { ViatomOxyModel, ViatomOxyModelDeviceOptions, ViatomOxyModelConnection, ViatomOxyModelMetadata } from "./types.js";
/** Familiar selected getters/native tools with exact model/registry/profile hints,one canonical live projection and exclusive cursor.
 * ppg:true selects classic1B via waveform:true;ppg:'raw-optical' selects distinct demand1C IR/red/motion.
 * Neither selection enables automatic S3 streams or establishes acquisition continuity.
 */
export declare function viatomOxyModelDevice<const M extends ViatomMapping, const N extends ViatomOxyModel>(mapping: M & Record<Exclude<keyof M, keyof ViatomMapping>, never>, input: ViatomOxyModelDeviceOptions<N>): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomOxyModelConnection<N>, import("../types.js").ViatomReading, import("../device.js").ViatomRoutes<M, ViatomOxyModelConnection<N>, ViatomOxyModelMetadata<N>>>;
