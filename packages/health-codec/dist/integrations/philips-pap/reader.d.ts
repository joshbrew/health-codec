import type { PhilipsPrs1Input, PhilipsPrs1Options, PhilipsPrs1Selector, PhilipsPrs1File } from "./types.js";
/** Independent PRS1 V2/V3 envelope reader. Setup reads/checks only the first header;each pull verifies one original body.
 * No resynchronization,DS2 decryption,body interpretation,clinical metric classification or automatic file/session merging.
 */
export declare function openPhilipsPrs1<const S extends PhilipsPrs1Selector = {}>(input: PhilipsPrs1Input, inputOptions?: PhilipsPrs1Options<S>): Promise<PhilipsPrs1File<S>>;
