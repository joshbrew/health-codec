import type { SourceIdentity } from "../../core/index.js";
import { type OwnedFileInput } from "../../files/owned-input.js";
import type { ResmedCardItem } from "./card.js";
export interface ResmedChecksumOptions {
    readonly signal?: AbortSignal;
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
    /** Default64KiB,hard1MiB. Opaque vendor format,not an assumed integer or checksum polynomial. */
    readonly maxBytes?: number;
}
export interface ResmedChecksumReading {
    readonly file: ResmedCardItem;
    readonly source: Readonly<SourceIdentity>;
    readonly data: {
        readonly kind: "resmed-checksum-sidecar";
        readonly verification: "unverified-vendor-format";
        readonly raw: Uint8Array;
    };
    /** Filename-related candidates only;plain/compressed counterparts are never silently preferred. */
    readonly companions: readonly ResmedCardItem[];
    readonly close: {
        readonly forced: boolean;
    };
    readonly complete: boolean;
}
/** Internal bounded opaque sidecar read on the one shared owner. No vendor CRC/authentication inference. */
export declare function loadResmedChecksum(open: (signal: AbortSignal) => OwnedFileInput | Promise<OwnedFileInput>, options: ResmedChecksumOptions): Promise<{
    raw: Uint8Array<ArrayBufferLike>;
    close: {
        readonly forced: boolean;
    };
}>;
