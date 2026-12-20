import { type AstmApplicationLimits, type AstmFrame, type AstmMessage } from "./types.js";
import { createAstmMessageDecoder } from "./application.js";
import { type AstmStreamOptions, type AstmPort, type AstmCloseReport, type AstmStreamStats } from "./client.js";
import type { SourceIdentity } from "../../core/index.js";
export type AstmMessageStreamOptions<P extends AstmPort = AstmPort> = AstmStreamOptions<P> & AstmApplicationLimits & {
    /** Default4096,max65536 native frame references for one message. */ readonly maxMessageFrames?: number;
    /** Default8MiB,max32MiB of retained complete native frames, including framing and neighboring message bytes. */ readonly maxNativeFrameBytes?: number;
};
export interface AstmMessageBatch {
    readonly source: SourceIdentity;
    readonly message: AstmMessage;
    readonly rawMessage: AstmMessage;
    /** Complete original frames contributing to this message. A shared frame can also contain neighboring messages; not a patient-filtered export. */ readonly frames: readonly AstmFrame[];
    /** Host receipt of the native frame containing the L-record CR; not a result/acquisition/UTC timestamp. */ readonly receivedTimeMs: number;
    /** Host decoder event index,including controls/retries;not a device sequence or clock. */
    readonly wireEventIndex: number;
    readonly diagnostics: AstmStreamStats;
}
export interface AstmMessageCloseReport extends AstmCloseReport {
    /** Separate from transport partialBytes; application record/message bytes plus any accepted-frame suffix. */ readonly applicationPartialBytes: number;
}
export interface AstmMessageConnection<P extends AstmPort = AstmPort> {
    readonly api: {
        readonly port: () => P;
    };
    readonly closed: boolean;
    /** Exactly one complete H-through-L application message; ENQ/EOT/ETX are not application completion. */ read(): Promise<AstmMessageBatch>;
    stats(): {
        readonly transport: AstmStreamStats;
        readonly application: ReturnType<ReturnType<typeof createAstmMessageDecoder>["stats"]>;
    };
    close(): Promise<AstmMessageCloseReport>;
}
/** Bounded receive-only ASTM H-through-L application reader. Receiver mode writes only explicit frame-level ACK/NAK;passive-tap mode never writes.
 * No background reads, sender, worklist/query execution, patient routing or inferred numeric/time normalization.
 */
export declare function connectAstmMessages<P extends AstmPort = AstmPort>(input: AstmMessageStreamOptions<P>): Promise<AstmMessageConnection<P>>;
