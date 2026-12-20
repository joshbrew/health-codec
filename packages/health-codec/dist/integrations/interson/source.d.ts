import { type IntersonRfFormat } from "./types.js";
import type { IntersonRfSource, IntersonRfSourceOptions, IntersonRfConnection } from "./source-types.js";
export declare function intersonFields(input: unknown, allowed: readonly string[]): Record<string, unknown>;
export declare const intersonSourceKeys: string[];
export declare const intersonBound: (n: unknown, d: number, max: number, min?: number) => number;
export declare function intersonSourceOptions<Input, F extends IntersonRfFormat, S extends IntersonRfSource<F>>(input: IntersonRfSourceOptions<Input, F, S>): Readonly<{
    format: F;
    open: IntersonRfSourceOptions<Input, F, S>["open"];
    maxRetainedBytes: number;
    timeoutMs: number;
    closeTimeoutMs: number;
    maxNativeBytes: number;
    maxNativeNodes: number;
    maxNativeDepth: number;
}>;
/** Open exactly one explicit supplied source with canonical owned deadlines/late-open cleanup.
 * The source itself owns any native queue/thread;this wrapper adds no history,prefetch,background drain or controls. */
export declare function openIntersonRfSource<Input, const F extends IntersonRfFormat, S extends IntersonRfSource<F>>(input: Input, configuration: IntersonRfSourceOptions<Input, F, S>, signal?: AbortSignal): Promise<IntersonRfConnection<F, S>>;
