import { type SourceIdentity } from "../../../core/index.js";
import { type ClassicCheckmeOptions, type ClassicCheckmeProfile } from "./classic.js";
import type { ViatomCheckmeLeInfoPins, ViatomCheckmeLeInfo, ViatomCheckmeLeDownloadOptions, ViatomCheckmeLeDownload, ViatomCheckmeLeNativeMetadata, ViatomCheckmeLeClose } from "../checkme-le/native-types.js";
type Pins = ViatomCheckmeLeInfoPins & {
    readonly BranchCode?: string;
};
export type ClassicCheckmeNativeSource<P extends ClassicCheckmeProfile, I extends Pins> = Omit<ClassicCheckmeOptions<P, I>, "source" | "signal"> & {
    readonly download?: Omit<ViatomCheckmeLeDownloadOptions, "signal">;
};
export type ClassicCheckmeSource<P extends ClassicCheckmeProfile, I extends Pins> = {
    readonly source: SourceIdentity;
} & ({
    readonly open: (signal: AbortSignal) => Uint8Array | Promise<Uint8Array>;
    readonly native?: never;
} | {
    readonly native: ClassicCheckmeNativeSource<P, I>;
    readonly open?: never;
});
export interface ClassicCheckmeAcquisition<P extends ClassicCheckmeProfile, I extends Pins> {
    readonly metadata: Omit<ViatomCheckmeLeNativeMetadata, "profile" | "info"> & {
        readonly profile: P;
        readonly info: ViatomCheckmeLeInfo & I;
    };
    readonly download: Omit<ViatomCheckmeLeDownload, "bytes">;
    readonly close: ViatomCheckmeLeClose;
}
/** Internal canonical native download/END/close composition for finite classic Checkme files. */
export declare function prepareClassicAcquisition<P extends ClassicCheckmeProfile, I extends Pins>(input: ClassicCheckmeSource<P, I>, maxBytes: number | undefined, name: string, profile: P): {
    source: Readonly<SourceIdentity>;
    open(signal: AbortSignal): Promise<{
        bytes: Uint8Array;
        receipt: ClassicCheckmeAcquisition<P, I> | null;
    }>;
};
export {};
