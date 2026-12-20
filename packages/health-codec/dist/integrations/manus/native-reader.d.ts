import type { ManusDecodeOptions } from "./reader.js";
import type { ManusNativeRecord, ManusNativeConnectionInfo, ManusNativeClose } from "./native-types.js";
/** Validate one owned native callback envelope. This is a DTO reader,not a socket/ABI parser.
 * One bounded snapshot covers all chunks/unknown fields;raw retains the complete source DTO.
 * Native clocks,units,float special values,typed bytes and user/glove identity are unchanged.
 */
export declare function decodeManusNativeRecord(input: unknown, options?: ManusDecodeOptions): Readonly<{
    data: ManusNativeRecord;
    raw: Readonly<{
        value: unknown;
        text?: string | undefined;
        bytes?: Uint8Array<ArrayBufferLike> | undefined;
    }>;
    logicalBytes: number;
}>;
/** Exact SDK-reported version is checked by the selected host workflow,not guessed from a host name. */
export declare function decodeManusNativeConnection(input: unknown, options?: ManusDecodeOptions): ManusNativeConnectionInfo;
/** Local SDK cleanup receipt only. A successful source status is not physical confirmation. */
export declare function decodeManusNativeClose(input: unknown, options?: ManusDecodeOptions): ManusNativeClose;
