import type { SourceIdentity } from "../../core/index.js";
import type { DuplexDatagramPort, DatagramCloseReport } from "../../local/datagrams.js";
import type { IntellivueAssociationRequestOptions, IntellivueNegotiatedAssociation, IntellivueAssociationFrame } from "./association-types.js";
import type { IntellivueMdsCreate, IntellivuePollObject } from "./commands.js";
import type { IntellivueSession, IntellivueReading } from "./session.js";
import type { IntellivueDataExportFrame } from "./types.js";
export type IntellivueActivePoll = {
    readonly objectType: IntellivuePollObject;
    readonly attributeGroup: number;
    /** Conservative per-object request floor,default1000ms;also respects the negotiated native period. */
    readonly intervalMs?: number;
} & ({
    readonly kind: "single";
    readonly activePeriodTicks125us?: never;
    readonly maximumObjects?: never;
} | {
    readonly kind: "extended";
    readonly objectType: "numerics" | "waves" | "alerts";
    readonly activePeriodTicks125us?: number;
    readonly maximumObjects?: number;
});
export interface IntellivueActiveOptions {
    readonly mode: "active-read-only";
    readonly source: SourceIdentity;
    /** Exact selected unicast IP literal/port;no DNS,discovery,broadcast or peer retargeting. */
    readonly peer: {
        readonly address: string;
        readonly port: number;
    };
    readonly association: IntellivueAssociationRequestOptions;
    readonly polls: readonly IntellivueActivePoll[];
    /** Explicit acknowledgment-clock policy;this never re-labels received monitor clocks as client time. */
    readonly resultClock: {
        readonly kind: "client-monotonic";
    } | {
        readonly kind: "host-supplied";
        readonly nowTicks125us: () => number;
    };
    readonly openDatagrams: (signal: AbortSignal) => DuplexDatagramPort | Promise<DuplexDatagramPort>;
    readonly signal?: AbortSignal;
    /** Whole setup/read operation budget,default15s,max300s. Long averaged streams may require a larger read budget. */
    readonly timeoutMs?: number;
    /** Default2s,max30s for graceful release plus owned port cleanup combined. */
    readonly closeTimeoutMs?: number;
    /** Initial poll confirmation/linked group deadline,default5s,max300s. */
    readonly replyTimeoutMs?: number;
    readonly maxItems?: number;
    readonly maxFramesPerReply?: number;
    readonly maxReplyBytes?: number;
    /** Bounded live request/renewal correlation slots,default32,max64. */
    readonly maxRequests?: number;
}
export interface IntellivueActiveCloseReport extends DatagramCloseReport {
    readonly associationReleased: boolean;
    readonly abortSent: boolean;
    /** Datagrams consumed only while awaiting release;no final-sample delivery guarantee. */
    readonly discardedDuringClose: number;
}
export interface IntellivueActiveSession extends IntellivueSession {
    association(): Readonly<IntellivueNegotiatedAssociation>;
    /** Most recently decoded/acknowledged Create and its complete source packet. */
    mds(): Readonly<IntellivueMdsCreate>;
    initialCreate(): Readonly<IntellivueReading>;
    lastControl(): IntellivueAssociationFrame;
    lastRemoteError(): Extract<IntellivueDataExportFrame, {
        kind: "error";
    }> | undefined;
    stats(): Readonly<{
        datagrams: number;
        packets: number;
        sent: number;
        polls: number;
        keepalives: number;
        requests: number;
        retainedReplyBytes: number;
    }>;
    close(): Promise<IntellivueActiveCloseReport>;
}
