import type { ViatomMapping } from "../../types.js";
import type { ViatomOxyModel } from "../types.js";
import type { ViatomOxyA5Options, ViatomOxyA5Connection, ViatomOxyA5Metadata } from "./types.js";
/** Familiar selected getOxygenSaturation/getHeartRate/getPpg/getActivity/getEvents/getProfile and canonical .api.connection().
 * ppg:'raw-optical' issues05/0701;display PPG shares combined04 with other metrics,not raw IR/red channels. */
export declare function viatomOxyA5Device<const M extends ViatomMapping, const N extends ViatomOxyModel>(mapping: M & Record<Exclude<keyof M, keyof ViatomMapping>, never>, input: Omit<ViatomOxyA5Options<N>, "signal">): import("../../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomOxyA5Connection<N>, import("../../types.js").ViatomReading, import("../../device.js").ViatomRoutes<M, ViatomOxyA5Connection<N>, ViatomOxyA5Metadata<N>>>;
