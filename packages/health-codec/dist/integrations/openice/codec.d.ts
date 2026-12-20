import type { OpenIceBatch, OpenIceSelection } from "./types.js";
import type { OpenIceTime } from "./model.js";
/** Decode our bounded gateway snapshot framing,not DDS/CDR. Binary float/array fields retain NaN,Infinity and signed zero. */
export declare function decodeOpenIceBatch(meta: unknown, body: Uint8Array, selection?: OpenIceSelection): OpenIceBatch;
/** Explicit exact conversion only for canonical Time_t nanoseconds. Native epoch/clock validity is not established. */
export declare function openIceTimeNs(time: OpenIceTime): bigint;
