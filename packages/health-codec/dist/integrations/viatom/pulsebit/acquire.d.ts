import { type SourceIdentity } from "../../../core/index.js";
import { type ClassicCheckmeAcquisition } from "../checkme/acquire.js";
import type { ViatomPulsebitModel } from "./types.js";
import type { ViatomPulsebitNativeOptions, ViatomPulsebitInfoPins, ViatomPulsebitNativeMetadata, ViatomPulsebitDownloadOptions } from "./native-types.js";
export type ViatomPulsebitNativeSource<N extends ViatomPulsebitModel = ViatomPulsebitModel> = Omit<ViatomPulsebitNativeOptions<N>, "source" | "signal"> & {
    readonly fileName: string;
    readonly download?: Omit<ViatomPulsebitDownloadOptions, "signal">;
};
export type ViatomPulsebitAcquisition<N extends ViatomPulsebitModel = ViatomPulsebitModel> = Omit<ClassicCheckmeAcquisition<"pulsebit-classic-sdk139", ViatomPulsebitInfoPins>, "metadata"> & {
    readonly metadata: ViatomPulsebitNativeMetadata<N>;
};
export type ViatomPulsebitRecordingSource<N extends ViatomPulsebitModel = ViatomPulsebitModel> = {
    readonly source: SourceIdentity;
} & ({
    readonly bytes: Uint8Array;
    readonly open?: never;
    readonly native?: never;
} | {
    readonly bytes?: never;
    readonly open: (signal: AbortSignal) => Uint8Array | Promise<Uint8Array>;
    readonly native?: never;
} | {
    readonly bytes?: never;
    readonly open?: never;
    readonly native: ViatomPulsebitNativeSource<NoInfer<N>>;
});
/** One shared classic acquisition path;complete END and clean owned close precede body parsing/exposure. */
export declare function preparePulsebitAcquisition<N extends ViatomPulsebitModel>(input: ViatomPulsebitRecordingSource<N>, model: N, maxBytes: number): {
    source: Readonly<SourceIdentity>;
    open(signal: AbortSignal): Promise<{
        bytes: Uint8Array;
        receipt: ViatomPulsebitAcquisition<N> | null;
    }>;
};
