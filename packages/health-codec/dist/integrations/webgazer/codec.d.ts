import { type WebGazerOptions, type WebGazerProfile, type WebGazerNativeFrame, type WebGazerCalibrationSample, type WebGazerCalibrationTarget, type WebGazerViewport } from "./types.js";
export declare function wgObject(value: unknown): Record<string, unknown>;
export declare function wgNumber(v: unknown, min?: number, max?: number): number;
export declare function wgUrl(v: unknown, base?: string): string;
export declare function wgViewport(input: unknown): WebGazerViewport;
export declare function wgTarget(input: unknown, viewport: WebGazerViewport): Required<WebGazerCalibrationTarget>;
export declare function webGazerConfig(input: WebGazerOptions): {
    profile: WebGazerProfile;
    source: WebGazerOptions["source"];
    bootstrapUrl?: string;
    frameUrl?: string;
    signal?: AbortSignal;
};
export declare function snapshotWebGazerFrame(input: unknown, maxBytes?: number, copy?: boolean): WebGazerNativeFrame;
export declare function snapshotWebGazerCalibration(input: unknown, maxBytes?: number, copy?: boolean): readonly WebGazerCalibrationSample[];
export declare function wgTransfers(value: unknown): Transferable[];
