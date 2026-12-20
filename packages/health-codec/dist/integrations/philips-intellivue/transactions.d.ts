import { type IntellivueDataExportFrame } from "./types.js";
export interface IntellivueTransactionOptions {
    /** Default4,max64 outstanding invoke IDs,each scoped by presentation context. */ readonly maxTransactions?: number;
    /** Default64,max256,including the terminal normal result. No silent eviction. */ readonly maxFramesPerTransaction?: number;
    /** Across all retained frames,default1MiB,range16bytes..16MiB. Caller-held completed frames are separate. */ readonly maxBufferedBytes?: number;
    /** Default15s,max300s from the first linked frame;not extended by continuations. */ readonly maxLifetimeMs?: number;
}
export interface IntellivueTransaction {
    readonly kind: "standalone" | "linked";
    /** Full individual packets in receive order,including the final empty result. No attribute merge,rounding,sorting or source-clock alignment. */
    readonly frames: readonly IntellivueDataExportFrame[];
}
export type IntellivueTransactionResult = {
    readonly kind: "pending";
    readonly frame: IntellivueDataExportFrame;
    readonly retainedFrames: number;
    readonly retainedBytes: number;
} | {
    readonly kind: "complete";
    readonly transaction: IntellivueTransaction;
};
export interface IntellivueTransactionTracker {
    /** Only frames from the canonical decoder in this module runtime. Header mutation,detached raw buffers,sequence drift or expired incomplete work fail closed.
     * nowMs defaults to monotonic performance.now();explicit times must be nondecreasing. No background timer or packet reader is created. */
    push(frame: IntellivueDataExportFrame, nowMs?: number): IntellivueTransactionResult;
    /** Explicit idle timeout check. Expiry is a terminal deadline error,not silent stale-data eviction. */
    check(nowMs?: number): void;
    stats(): Readonly<{
        closed: boolean;
        transactions: number;
        frames: number;
        bufferedBytes: number;
    }>;
    /** Finite-capture end check;incomplete transactions throw format. Does not prove live monitor acquisition stopped. */ finish(): void;
    close(): void;
}
/** Bounded passive ROLRS/RORS coordination,without hiding or rewriting any native packet. */
export declare function createIntellivueTransactionTracker(input?: IntellivueTransactionOptions): IntellivueTransactionTracker;
