import { type SourceIdentity } from "../../../core/index.js";
import type { ViatomCheckmeLeNativeOptions, ViatomCheckmeLeDownloadOptions, ViatomCheckmeLeDownload, ViatomCheckmeLeNativeMetadata, ViatomCheckmeLeClose } from "./native-types.js";
export type ViatomCheckmeLeNativeSource = Omit<ViatomCheckmeLeNativeOptions, "source" | "signal"> & {
    /** Host-owned bounds/callbacks;signal is the common session lifetime. */ readonly download?: Omit<ViatomCheckmeLeDownloadOptions, "signal">;
};
export type ViatomCheckmeLeSourceOptions = {
    readonly source: SourceIdentity;
} & ({
    readonly open: (signal: AbortSignal) => Uint8Array | Promise<Uint8Array>;
    readonly native?: never;
} | {
    readonly native: ViatomCheckmeLeNativeSource;
    readonly open?: never;
});
export type ViatomCheckmeLeRecordingSourceOptions = {
    readonly source: SourceIdentity;
} & ({
    readonly open: (signal: AbortSignal) => Uint8Array | Promise<Uint8Array>;
    readonly native?: never;
} | {
    readonly native: ViatomCheckmeLeNativeSource & {
        readonly fileName: string;
    };
    readonly open?: never;
});
/** Control/identity/END/close receipts,not a second file-byte history or a live native client. */
export interface ViatomCheckmeLeAcquisition {
    readonly metadata: ViatomCheckmeLeNativeMetadata;
    readonly download: Omit<ViatomCheckmeLeDownload, "bytes">;
    readonly close: ViatomCheckmeLeClose;
}
/** LE policy wrapper;canonical finite native acquisition is shared with other classic profiles. */
export declare function prepareCheckmeLeAcquisition(input: ViatomCheckmeLeSourceOptions, maxBytes: number | undefined, name: string): {
    source: Readonly<SourceIdentity>;
    open(signal: AbortSignal): Promise<{
        bytes: Uint8Array;
        receipt: import("../checkme/acquire.js").ClassicCheckmeAcquisition<"checkme-le-classic-v1", import("./native-types.js").ViatomCheckmeLeInfoPins> | null;
    }>;
};
