import type { ViatomS3Parameters } from "../../oxy-s3/types.js";
import type { ViatomOxyA5Config } from "./types.js";
/** doae.dofg reads through byte11,despite the dispatcher's weaker nine-byte guard. Require complete data.
 * Neither the UTC byte,averaging field nor storage interval gains an invented physical unit. */
export declare function decodeViatomOxyA5Config(input: Uint8Array): ViatomOxyA5Config;
/** Same native doad.final parameter layout as automatic17;one canonical field/sleep decoder. */
export declare function decodeViatomOxyA5Parameters(input: Uint8Array): ViatomS3Parameters;
/** Common dispatcher requires20 parameter bytes plus six-byte offset/count wave header,even for zero samples. */
export declare function decodeViatomOxyA5Live(input: Uint8Array): import("../../types.js").ViatomLive;
