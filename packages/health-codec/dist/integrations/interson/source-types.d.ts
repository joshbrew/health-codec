import type { IntersonRfFormat, IntersonRfFrame, IntersonRfOptions } from "./types.js";
/** Plain metadata value trees only. Buffers/typed arrays and bigint/NaN/undefined remain exact values;
 * native pointers,functions,class instances,accessors,cycles and shared buffers are not transportable metadata. */
export type IntersonNativeValue = undefined | null | boolean | number | bigint | string | ArrayBuffer | ArrayBufferView | readonly IntersonNativeValue[] | {
    readonly [key: string]: IntersonNativeValue;
};
export type IntersonRfPacket<Native = unknown> = {
    readonly kind: "rf";
    /** One complete selected callback. Must remain stable until read() settles and the consumer snapshots it. */ readonly data: Uint8Array;
    /** Unmodified provider DTO values;copied/bounded separately from RF. No source clock/unit is added. */ readonly native?: Native;
    /** Optional checked final frame for finite playback;omitted/false means live/more data. */ readonly done?: boolean;
} | {
    readonly kind: "event";
    readonly native: Native;
} | {
    readonly kind: "end";
};
export interface IntersonRfSource<F extends IntersonRfFormat = IntersonRfFormat, Native = unknown> {
    /** Explicit host contract,checked at setup and each read;not firmware detection. */ readonly format: F;
    /** One native dequeue/receive on demand. Null is temporarily empty;kind:end is finite EOF. No hidden poll loop is required. */
    read(signal: AbortSignal): Promise<IntersonRfPacket<Native> | null>;
    /** Detach/drain the owned source;return forced:true if native cleanup was not confirmed. May be async. */
    close(): unknown | Promise<unknown>;
}
export type IntersonSourceNative<S extends IntersonRfSource> = Extract<NonNullable<Awaited<ReturnType<S["read"]>>>, {
    kind: "rf" | "event";
}> extends {
    native?: infer N;
} ? N : undefined;
export interface IntersonRfProfile<F extends IntersonRfFormat = IntersonRfFormat> {
    readonly format: F;
    readonly kind: "rf";
    readonly lines: F extends "seemore-sdk1-rf" ? 241 : 127;
    readonly samplesPerLine: 2048;
    readonly byteOrder: "little-endian";
    readonly unit: "native-digital-counts";
    /** This wrapper supplies no native USB/managed runtime. */ readonly route: "supplied-source";
}
export interface IntersonRfSourceOptions<Input, F extends IntersonRfFormat, S extends IntersonRfSource<F>> extends IntersonRfOptions<F> {
    /** Select an already authorized host source;called only on start/open,with a lifetime signal. The wrapper owns its close(). */
    readonly open: (input: Input, signal: AbortSignal) => S | Promise<S>;
    /** Per complete open/read operation:default15s,max300s;does not preempt synchronous decoding or native code. */ readonly timeoutMs?: number;
    /** Cleanup confirmation:default2s,max30s. Expiry returns forced:true and fences late results. */ readonly closeTimeoutMs?: number;
    /** Metadata snapshot backing/string budget:default64KiB,max16MiB. Bounds are independent of RF;full aliased backing buffers count once. */ readonly maxNativeBytes?: number;
    /** Metadata value/property/element visits:default1024,max16384. */ readonly maxNativeNodes?: number;
    /** Metadata nesting default8,max16. Cycles reject;shared references are copied by value. */ readonly maxNativeDepth?: number;
}
export interface IntersonRfReading<F extends IntersonRfFormat = IntersonRfFormat, Native = unknown> {
    readonly kind: "rf" | "event" | "end" | "profile";
    readonly profile: IntersonRfProfile<F>;
    readonly frame: Extract<IntersonRfFrame, {
        format: F;
    }> | null;
    readonly native: Native | undefined;
    /** Additional metadata allocation estimate,including all snapshotted typed buffers;not engine heap usage. */ readonly nativeRetainedBytes: number;
    readonly done: boolean;
}
export interface IntersonRfConnection<F extends IntersonRfFormat, S extends IntersonRfSource<F>> {
    readonly profile: IntersonRfProfile<F>;
    readonly closed: boolean;
    readonly api: {
        /** Concrete host methods/JSDoc are preserved. Direct reads/control can invalidate managed ordering/ownership. */ source(): S;
        readonly lastCloseResult: {
            readonly forced: boolean;
        } | undefined;
        /** True only after actual clean release,including a late acknowledgement after an earlier forced receipt. */ readonly cleanupConfirmed: boolean;
    };
    /** One bounded source pull+RF/metadata snapshot;null means empty. No prefetch,background drain or frame cache. */
    read(): Promise<IntersonRfReading<F, IntersonSourceNative<S>> | null>;
    stats(): Readonly<{
        framesRead: number;
        emptyPulls: number;
        ended: boolean;
        cachedFrames: 0;
        closed: boolean;
    }>;
    close(): Promise<{
        readonly forced: boolean;
    }>;
}
/** Common pull tuning is separate from the low-level source's operation/metadata budgets. */
export interface IntersonRfDeviceOptions<Input, F extends IntersonRfFormat, S extends IntersonRfSource<F>> extends IntersonRfSourceOptions<Input, F, S> {
    /** Empty-pull backoff starts at10ms;range1..1000. Sources that block until data need no empty polling. */ readonly emptyPollMs?: number;
    /** Empty-pull backoff ceiling,default250ms;range emptyPollMs..5000. No timer remains while idle/yielded. */ readonly maxEmptyPollMs?: number;
    /** Unrelated native events skipped by an imaging request,default64,max4096. Use events to receive all. */ readonly maxSkippedReadings?: number;
}
