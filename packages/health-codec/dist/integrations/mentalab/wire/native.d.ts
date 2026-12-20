import type { MentalabControl, MentalabNativeOptions, MentalabNativeConnection } from "./native-types.js";
/** Owned live acquisition over selected GATT/USB or an explicit host duplex port.
 * Exactly one physical parser/reader;commands observe snapshots without draining the bounded raw FIFO.
 */
export declare function connectMentalabNative<const G extends readonly MentalabControl[] = readonly []>(input: MentalabNativeOptions<G>): Promise<MentalabNativeConnection<G>>;
