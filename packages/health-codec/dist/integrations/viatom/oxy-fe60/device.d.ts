import type { ViatomMapping } from "../types.js";
import type { ViatomOxyModel } from "../oxy-models/types.js";
import type { ViatomFe60DeviceOptions, ViatomFe60Connection, ViatomFe60Metadata } from "./types.js";
/**
 * Inert common definition: `start({})` opens the selected classic FE60 session and validates INFO before data access.
 * Choose `ppg:'raw-optical'` for full IR/red words or `ppg:true` with waveform:true for display bytes.
 * Selected getters retain concrete types; `.api.connection()` exposes all canonical classic native tools and exact model/radio metadata.
 * Each getter acquires a separate observation through one exclusive demand cursor; raw preserves source bytes and receipt clocks.
 */
export declare function viatomFe60Device<const M extends ViatomMapping, const N extends ViatomOxyModel>(mapping: M & Record<Exclude<keyof M, keyof ViatomMapping>, never>, input: ViatomFe60DeviceOptions<N>): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomFe60Connection<N>, import("../types.js").ViatomReading, import("../device.js").ViatomRoutes<M, ViatomFe60Connection<N>, ViatomFe60Metadata<N>>>;
