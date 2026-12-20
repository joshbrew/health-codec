import { Budget, type Ref, type Env, type Limits } from "./shared.js";
import type { MrdByteSource } from "./types.js";
/** One bounded source packet and one in-progress raw record; no speculative record reads. */
export declare class Cursor {
    readonly source: MrdByteSource;
    readonly options: Limits;
    readonly signal: AbortSignal;
    buffer: Uint8Array<ArrayBuffer>;
    at: number;
    received: number;
    private captureBuffer;
    used: number;
    eof: boolean;
    constructor(source: MrdByteSource, options: Limits, signal: AbortSignal);
    begin(): void;
    private reserve;
    private capture;
    private bufferedByte;
    release(): void;
    fill(): Promise<boolean>;
    take(n: number): Promise<Uint8Array>;
    byte(): Promise<number>;
    unsigned(): Promise<bigint>;
    signed(): Promise<bigint>;
    string(max: number): Promise<string>;
    end(): Uint8Array<ArrayBuffer>;
    line(): Promise<boolean>;
    buffered(): number;
}
export declare function binaryValue(c: Cursor, t: Ref, b: Budget, env?: Env, depth?: number): Promise<unknown>;
