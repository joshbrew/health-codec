import { type ViatomNativeFileAcquisition, type ViatomFileAcquisitionInput } from "../file-acquisition.js";
import type { ViatomLpBp2wNativeOptions, ViatomLpBp2wMetadata } from "./types.js";
export interface ViatomLpBp2wAcquisition extends ViatomNativeFileAcquisition<ViatomLpBp2wMetadata, "lpbp2w"> {
}
export type ViatomLpBp2wInput = ViatomFileAcquisitionInput<Omit<ViatomLpBp2wNativeOptions, "source" | "signal">, "lpbp2w">;
export declare function lpBp2wAcquisition(input: ViatomLpBp2wInput, maxBytes: number): {
    source: Readonly<import("../../../core/source.js").SourceIdentity>;
    acquire(signal: AbortSignal): Promise<{
        bytes: Uint8Array;
        receipt: ViatomNativeFileAcquisition<ViatomLpBp2wMetadata, "lpbp2w"> | null;
    }>;
};
