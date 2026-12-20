import type { SourceIdentity } from "../../core/index.js";
import { type OrbbecSelection, type OrbbecDescriptor, type OrbbecBatch } from "./types.js";
export declare function orbbecObject(v: unknown, keys?: readonly string[]): Record<string, unknown>;
export declare function orbbecArray(v: unknown, max: number): unknown[];
export declare function orbbecInteger(v: unknown, min?: number, max?: number): number;
export declare function orbbecText(v: unknown, max?: number): string;
export declare function orbbecEnum(v: unknown): {
    id: number;
    name: string;
};
export declare function orbbecSource(v: unknown): Readonly<SourceIdentity>;
export declare const orbbecVideoStreams: readonly ["depth", "color", "colorLeft", "colorRight", "infrared", "infraredLeft", "infraredRight"];
export declare function orbbecSelection(v: unknown): OrbbecSelection;
export declare function orbbecSelections(v: unknown): readonly OrbbecSelection[];
export declare function orbbecDeviceInfo(v: unknown): {
    name: string | null;
    serial: string;
    uid: string;
    connectionType: string | null;
    pid: number;
    vid: number;
};
export declare function validateOrbbecDescriptor(v: unknown, serial: string, streams: readonly OrbbecSelection[]): OrbbecDescriptor;
/** Validates bounded headers and borrows immutable owned byte snapshots. Injected producers must never recycle admitted arrays. */
export declare function validateOrbbecBatch(v: unknown, owner: SourceIdentity, streams: readonly OrbbecSelection[], maxBytes?: number): OrbbecBatch;
