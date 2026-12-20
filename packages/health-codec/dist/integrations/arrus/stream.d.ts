import type { UltrasoundLimits, UltrasoundSource, UltrasoundConnection } from "./types.js";
/** One demand-driven cursor, no prefetch or retry. A read deadline includes header, metadata and sample bytes; it excludes consumer idle time. */
export declare function ultrasoundConnection<S extends UltrasoundSource>(source: S, options?: UltrasoundLimits & {
    readonly timeoutMs?: number;
}): UltrasoundConnection & {
    readonly api: {
        readonly source: S;
    };
};
