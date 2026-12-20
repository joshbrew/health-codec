import type { TeslasuitSelection, TeslasuitStreams, TeslasuitStream, TeslasuitSubsystem, TeslasuitStreamMode } from './device-types.js';
export declare class TeslasuitDeviceError extends Error {
    readonly code: 'input' | 'identity' | 'format' | 'capacity' | 'source' | 'closed' | 'aborted' | 'busy' | 'ownership';
    constructor(code: 'input' | 'identity' | 'format' | 'capacity' | 'source' | 'closed' | 'aborted' | 'busy' | 'ownership');
}
export declare const fail: (code: TeslasuitDeviceError['code']) => never;
export declare const fields: (v: unknown, keys: readonly string[]) => Record<string, unknown>;
export declare function text(v: unknown): v is string;
/** Capture data methods,including class prototype methods,without evaluating accessors. */
export declare function method(input: unknown, key: string): Function | undefined;
export declare function object(v: unknown): Record<string, unknown>;
export declare const small: (v: unknown) => unknown;
export declare function integer(v: unknown, min: number, max: number): number;
export declare const streamNames: TeslasuitStream[];
export declare function streams(input: unknown): TeslasuitStreams;
export declare function subsystemModes(s: TeslasuitStreams): Map<TeslasuitSubsystem, TeslasuitStreamMode>;
export declare function sameStreams(a: unknown, b: TeslasuitStreams): undefined;
export declare function sameDevice(a: unknown, b: TeslasuitSelection['device']): undefined;
export declare function selection(input: unknown): TeslasuitSelection;
export declare function sameVersion(a: unknown, b: unknown): undefined;
/** Validate an already-owned complete callback envelope subtree. No allocation/copy of sample buffers here. */
export declare function streamData(kind: TeslasuitStream, input: unknown): void;
