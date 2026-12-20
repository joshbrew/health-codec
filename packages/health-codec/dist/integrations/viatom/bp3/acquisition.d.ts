import { type ViatomNativeFileAcquisition, type ViatomFileAcquisitionInput } from "../file-acquisition.js";
import type { ViatomBp3NativeOptions, ViatomBp3Metadata } from "./types.js";
export interface ViatomBp3Acquisition extends ViatomNativeFileAcquisition<ViatomBp3Metadata, "bp3"> {
}
export type ViatomBp3Input = ViatomFileAcquisitionInput<Omit<ViatomBp3NativeOptions, "source" | "signal">, "bp3">;
export declare function bp3Acquisition(input: ViatomBp3Input, maxBytes: number): {
    source: Readonly<import("../../../core/source.js").SourceIdentity>;
    acquire(signal: AbortSignal): Promise<{
        bytes: Uint8Array;
        receipt: ViatomNativeFileAcquisition<ViatomBp3Metadata, "bp3"> | null;
    }>;
};
