import type { SourceIdentity } from "../../core/index.js";
import type { eyeLinkEyeSchema, eyeLinkSchemas } from "./schema.js";
/** Tracker milliseconds since activation, NOT Unix time. Wide Python integers remain bigint. */
export type EyeLinkTime = number | bigint;
export type EyeLinkXY = readonly [number, number];
export type EyeLinkXYZ = readonly [number, number, number];
type Value<T> = T extends "time" ? EyeLinkTime : T extends "xy" ? EyeLinkXY : T extends "xyz" ? EyeLinkXYZ : T extends "boolean" ? boolean : T extends "text" ? string : T extends "numbers" | "integers" ? readonly number[] : T extends "eye" ? EyeLinkEye | null : number;
type Fields<S> = {
    readonly [K in keyof S]: Value<S[K]>;
};
/** Gaze is configured display pixels; HREF angular units and raw pupil camera coordinates are not degrees.
 * Pupil size is native arbitrary area OR diameter units. -32768 and zero remain unmodified.
 */
export type EyeLinkEye = Fields<typeof eyeLinkEyeSchema>;
export type EyeLinkKind = keyof typeof eyeLinkSchemas;
export type EyeLinkTypeCodes = {
    sample: 200;
    eyeEvent: 3 | 4 | 5 | 6 | 7 | 8 | 9;
    message: 24;
    button: 25;
    input: 28;
    lost: 63;
};
export type EyeLinkData<K extends EyeLinkKind> = K extends keyof EyeLinkTypeCodes ? Omit<Fields<(typeof eyeLinkSchemas)[K]>, "getType"> & {
    readonly getType: EyeLinkTypeCodes[K];
} : Fields<(typeof eyeLinkSchemas)[K]>;
/** Getter-result snapshot, not the Python object or a binary EDF structure.
 * Sequence is host acquisition order, never a sorted/converted tracker timestamp.
 * Narrow `kind` to get exact payload hints, including head/ellipse/raw corneal-reflection fields.
 */
export type EyeLinkRecord<K extends EyeLinkKind = EyeLinkKind> = {
    [P in K]: {
        readonly kind: P;
        readonly sequence: number;
        readonly data: EyeLinkData<P>;
    };
}[K];
export interface EyeLinkBatch<K extends EyeLinkKind = EyeLinkKind> {
    readonly source: Readonly<SourceIdentity>;
    readonly records: readonly EyeLinkRecord<K>[];
    readonly clock: {
        readonly unit: "ms";
        readonly epoch: null;
        readonly domain: "eyelink-tracker";
    };
}
/** Explicit caller-owned descriptor; no discovery, hardware identity or SDK compatibility is inferred. */
export interface EyeLinkProfile {
    readonly address: string;
    readonly sdkVersion: string;
    readonly trackerVersion: string;
    readonly pupilUnit: "area-arbitrary" | "diameter-arbitrary" | "unknown";
}
export interface EyeLinkConnection {
    readonly source: Readonly<SourceIdentity>;
    readonly ready?: Promise<unknown>;
    readonly closed: boolean;
    metadata(): EyeLinkProfile;
    /** One destructive ordered pull. null is idle, not end-of-stream. No newest-only cache. */
    read(): Promise<EyeLinkBatch | null>;
    close(): unknown;
}
export interface EyeLinkSourceOptions<C extends EyeLinkConnection> {
    readonly source: SourceIdentity;
    readonly address: string;
    readonly connect: (signal: AbortSignal) => C | Promise<C>;
}
export declare class EyeLinkError extends Error {
    readonly code: "input" | "format" | "ownership" | "aborted" | "closed" | "busy" | "deadline" | "backend" | "backend-missing" | "backend-version" | "unsupported" | "device" | "capacity";
    readonly nativeStatus?: number | undefined;
    constructor(code: "input" | "format" | "ownership" | "aborted" | "closed" | "busy" | "deadline" | "backend" | "backend-missing" | "backend-version" | "unsupported" | "device" | "capacity", nativeStatus?: number | undefined);
}
export {};
