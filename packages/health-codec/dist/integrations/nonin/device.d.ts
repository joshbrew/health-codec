import { type PullDeviceDefinition } from "../../api/pull.js";
import { type NoninFormat, type NoninOptions, type NoninBatch, type NoninConnection, type NoninPacket, type NoninWavePacket } from "./types.js";
type Setup = Partial<Pick<NoninOptions, "source" | "openPort">>;
type BaseRoute<F extends NoninFormat, K extends "pulseRate" | "oxygenSaturation"> = {
    read: (connection: NoninConnection<F>) => Promise<NoninBatch<F>>;
    select: (batch: NoninBatch<F>) => NoninPacket<F>[K];
};
type Routes<F extends NoninFormat> = {
    heartRate: BaseRoute<F, "pulseRate">;
    oxygenSaturation: BaseRoute<F, "oxygenSaturation">;
} & (F extends 2 | 7 ? {
    ppg: {
        read: (connection: NoninConnection<F>) => Promise<NoninBatch<F>>;
        select: (batch: NoninBatch<F>) => NoninWavePacket<F>["ppg"];
    };
} : {});
/** Familiar getters with every native average preserved in data, and the complete source/packet/quality in raw.
 * Format1 deliberately has no getPpg. Each getter consumes the next packet; read once via .api.connection().read() to correlate families in the same packet.
 * Setup cannot retarget host-pinned identity/port. Disconnect closes the owned link without sending device controls.
 */
export declare function noninDevice<const F extends NoninFormat>(format: F, input?: Partial<Omit<NoninOptions<F>, "format" | "signal">>): PullDeviceDefinition<Setup, NoninConnection<F>, NoninBatch<F>, Routes<F>>;
export {};
