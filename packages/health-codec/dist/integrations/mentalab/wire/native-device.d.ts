import { type MentalabWireSelection } from "./types.js";
import type { MentalabControl, MentalabNativeOptions } from "./native-types.js";
/** Familiar selected getters with an owned selected GATT/USB/host stream.
 * Start performs only stream setup;native setting/memory/reset tools exist only for literal host grants at .api.connection().
 */
export declare function mentalabNativeDevice<const S extends MentalabWireSelection, const G extends readonly MentalabControl[] = readonly []>(selection: S, input: Omit<MentalabNativeOptions<G>, "signal">): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, import("./native-types.js").MentalabNativeConnection<G>, {
    readonly profile: ReturnType<import("./native-types.js").MentalabNativeConnection<G>["metadata"]>;
} | Awaited<ReturnType<import("./native-types.js").MentalabNativeConnection<G>["read"]>>, import("./device.js").MentalabWireRoutes<S, import("./native-types.js").MentalabNativeConnection<G>>>;
