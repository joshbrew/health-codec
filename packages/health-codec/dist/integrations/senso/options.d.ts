import type { SensoProtocol } from './types.js';
export declare const fields: (v: unknown, keys: readonly string[]) => Record<string, unknown>;
export declare const limit: (v: unknown, def: number, max: number) => number;
export declare function protocol(v: unknown): SensoProtocol;
export declare function decodeOptions(input: unknown, extra?: readonly string[]): Record<string, unknown> & {
    protocol: SensoProtocol;
    maxFrameBytes: number;
    maxValues: number;
    maxDepth: number;
};
export declare const mac: (v: unknown) => boolean;
/** Borrowed view with intrinsic typed-array accessors;no input iterator,constructor,slice or property getter executes. */
export declare function byteView(input: unknown): Uint8Array;
