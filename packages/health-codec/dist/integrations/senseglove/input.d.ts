import type { SenseGloveOutput, SenseGloveModel, SenseGloveProfile, SenseGloveFrame, SenseGloveOpened, SenseGloveStop, SenseGloveNativeClose, SenseGloveOutputReceipt } from "./types.js";
export declare class SenseGloveError extends Error {
    readonly code: "input" | "busy" | "closed" | "aborted" | "deadline" | "native" | "protocol" | "unsupported";
    readonly native?: unknown;
    constructor(code: "input" | "busy" | "closed" | "aborted" | "deadline" | "native" | "protocol" | "unsupported", native?: unknown);
}
export declare const fields: (v: unknown, keys: readonly string[]) => Record<string, unknown>;
export declare function integer(v: unknown, min: number, max: number): number;
export declare function number(v: unknown, min: number, max: number): number;
export declare function text(v: unknown, max?: number): string;
export declare function model(v: unknown): SenseGloveModel;
export declare function readSenseGloveOutput(v: unknown, m: SenseGloveModel, maxHold: number): SenseGloveOutput;
/** Snapshot native DTOs without executing accessors/iterators; retain native float sentinels and extra fields. */
export declare function snapshot<T>(value: T): T;
export declare function readSenseGloveProfile(v: unknown): SenseGloveProfile;
export declare function readSenseGloveOpened(v: unknown): SenseGloveOpened;
export declare function readSenseGloveFrame(v: unknown): SenseGloveFrame;
export declare function readSenseGloveStop(v: unknown): SenseGloveStop;
export declare function readSenseGloveClose(v: unknown): SenseGloveNativeClose;
export declare function readSenseGloveReceipt(v: unknown): SenseGloveOutputReceipt;
