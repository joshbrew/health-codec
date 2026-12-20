import { type SourceIdentity } from "../../core/index.js";
import { type AstmFrame, type AstmWireEvent, type AstmLinkStats } from "./types.js";
import { createAstmWireDecoder } from "./codec.js";
export interface AstmPort {
    readonly ready: Promise<void>;
    readonly closed: boolean;
    read(): Promise<{
        readonly bytes: Uint8Array;
        readonly receivedTimeMs: number;
    }>;
    /** Required only in explicit receiver mode; this client sends ACK/NAK only. */ readonly write?: (bytes: Uint8Array) => Promise<void>;
    close(): Promise<{
        readonly forced: boolean;
    }>;
}
export interface AstmProtocolContext {
    readonly signal: AbortSignal;
    readonly receivedTimeMs: number;
    readonly source: SourceIdentity;
}
interface AstmBaseOptions<P extends AstmPort> {
    readonly source: SourceIdentity;
    readonly openPort: (signal: AbortSignal) => P | Promise<P>;
    readonly signal?: AbortSignal;
    /** Library whole-operation deadline; site/device protocol timing must be configured separately. Default15s,max5min. */ readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
    readonly maxChunkBytes?: number;
    readonly maxFrameTextBytes?: number;
    /** Default6,max256 invalid/rejected events per frame read. */ readonly maxRejectedEvents?: number;
    /** Optional host-owned journal; complete copied incoming events, including duplicates, controls and rejected bytes. No file is created implicitly. */ readonly onProtocol?: (event: AstmWireEvent, context: AstmProtocolContext) => void | Promise<void>;
}
export type AstmStreamOptions<P extends AstmPort = AstmPort> = AstmBaseOptions<P> & ({
    readonly mode: "passive-tap";
    readonly acceptFrame?: never;
    readonly allowSession?: never;
} | {
    readonly mode: "receiver";
    /** Explicit frame-level acceptance policy, called before advancing sequence or ACK. true does not by itself mean durable/clinical acceptance. */ readonly acceptFrame: (frame: AstmFrame, context: AstmProtocolContext) => boolean | Promise<boolean>;
    /** Optional host capacity policy for ENQ;false sends NAK. Called only during a demanded read. */ readonly allowSession?: () => boolean;
});
export interface AstmFrameBatch {
    readonly source: SourceIdentity;
    readonly frame: AstmFrame;
    readonly receivedTimeMs: number;
    /** Host decoder event index,including controls/retries;not a device sequence or clock. */
    readonly wireEventIndex: number;
}
export interface AstmCloseReport {
    readonly forced: boolean;
    readonly portClosed: boolean;
    readonly partialBytes: number;
    readonly nativeAcquisitionStopped: false;
}
export interface AstmStreamStats {
    readonly wire: ReturnType<ReturnType<typeof createAstmWireDecoder>["stats"]>;
    readonly link: AstmLinkStats;
    readonly policyRejections: number;
    readonly repliesSent: number;
}
export interface AstmStream<P extends AstmPort = AstmPort> {
    /** Exact owned host port; no second reader or automatic native calls. */
    readonly api: {
        readonly port: () => P;
    };
    readonly closed: boolean;
    readFrame(): Promise<AstmFrameBatch>;
    stats(): AstmStreamStats;
    close(): Promise<AstmCloseReport>;
}
/** One owned byte source and one demanded read. No background drain, reconnect, sender/orders, socket scan or runtime installation.
 * Receiver ACK/NAK is opt-in. Read/stream consumers must advance within the site's protocol response budget; idle pauses may cause peer retry/timeout.
 */
export declare function connectAstmStream<P extends AstmPort = AstmPort>(input: AstmStreamOptions<P>): Promise<AstmStream<P>>;
export {};
