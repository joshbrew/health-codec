import type { SourceIdentity } from "../../core/index.js";
import type { PhilipsCardItem } from "./card.js";
import type { PhilipsPrs1Options, PhilipsPrs1Reading } from "./types.js";
import type { PhilipsReportBatch, PhilipsReportProfile } from "./report-types.js";
import type { OwnedFileInput } from "../../files/owned-input.js";
export interface PhilipsSessionOptions {
    /** Exact .000/.001 paths selected as candidate anchors. Every checked chunk in each file is considered;no filename-ID filtering. */
    readonly anchorPaths: readonly string[];
    /** Explicit .002/.005/.006 supporting paths,including across P directories in the same selected machine. Default none;no implicit card-wide body scan. */
    readonly paths?: readonly string[];
    /** Required host assertion of a common unchanged device-reported clock. Not UTC,authenticated synchronization or permission to repair resets. */
    readonly clock: "shared-device-reported-seconds";
    readonly signal?: AbortSignal;
    readonly parser?: Omit<PhilipsPrs1Options, "signal" | "expected" | "consistency">;
    /** Default5000ms/hard300000 per file operation;whole collection deadline also applies. */
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
    /** Whole collection deadline,default30000ms/hard300000ms. */
    readonly operationTimeoutMs?: number;
    /** Defaults128files/4096total chunks;hard2048files/65536chunks. Checked before native allocations. */
    readonly maxFiles?: number;
    readonly maxChunks?: number;
    /** Retained original chunk bytes,default16MiB/hard128MiB. Does not measure host buffers,temporary input snapshots or JS heap overhead. */
    readonly maxNativeBytes?: number;
    /** Aggregate decoded anchor records/settings,default65536each/hard262144each. */
    readonly maxReportRecords?: number;
    readonly maxSettings?: number;
    /** Default65536/hard1000000 native-key/clock candidates and reported competing links. */
    readonly maxAssociations?: number;
    /** Default1000000/hard10000000 bounded comparisons,including conflicting anchor windows. */
    readonly maxComparisons?: number;
}
export type PhilipsSessionAnchorIssue = "unsupported-report-format" | "unresolved-report-clock" | "equipment-sequence" | "mask-sequence" | "nonpositive-equipment-span" | "timestamp-word-overflow" | "overlapping-anchor" | "record-outside-equipment";
/** Candidate report-declared mask windows. Consult the parent anchor issues/bounds before associating;not clinically verified intervals. */
export interface PhilipsSessionMaskWindow {
    readonly onRecordIndex: number;
    readonly offRecordIndex: number;
    readonly startRawSeconds: number;
    readonly endRawSeconds: number;
}
export interface PhilipsSessionAnchor {
    readonly id: string;
    readonly path: string;
    readonly chunkIndex: number;
    readonly sessionIdRaw: number;
    readonly family: number;
    readonly familyVersion: number;
    readonly fileVersion: 2 | 3;
    readonly profile: PhilipsReportProfile | null;
    readonly report: PhilipsReportBatch | null;
    readonly issues: readonly PhilipsSessionAnchorIssue[];
    /** Declared equipment bounds under the host clock assertion;null when not established by a complete compatible report sequence. Not verified clinical duration. */
    readonly startRawSeconds: number | null;
    readonly endRawSeconds: number | null;
    readonly masks: readonly PhilipsSessionMaskWindow[];
    readonly overlappingAnchorIds: readonly string[];
}
export interface PhilipsSessionFile {
    readonly file: PhilipsCardItem;
    readonly source: Readonly<SourceIdentity>;
    /** One canonical original checked reading per chunk. Filename stems never filter the file. */
    readonly readings: readonly PhilipsPrs1Reading[];
    readonly close: {
        readonly forced: false;
    };
}
export interface PhilipsSessionAssociation {
    readonly path: string;
    readonly chunkIndex: number;
    readonly sessionIdRaw: number;
    readonly family: number;
    readonly familyVersion: number;
    readonly fileVersion: 2 | 3;
    readonly extension: number;
    readonly reportedOriginWord: number;
    /** Header/clock evidence only. associated requires a unique compatible anchor and fitting nominal extent;
     * ambiguous retains overlapping anchors;anchor-unresolved retains missing clock/sequence evidence;
     * outside-anchor and nominal-extent-outside-anchor fence declared clock bounds;unmatched has no native-key anchor;
     * competing-support retains same-role/origin rivals;unsupported-role-layout has no selected compatible role contract.
     * Does not establish individual sample/event containment,verified duration or clinical validity.
     */
    readonly status: "associated" | "ambiguous" | "unmatched" | "anchor-unresolved" | "outside-anchor" | "nominal-extent-outside-anchor" | "competing-support" | "unsupported-role-layout";
    /** Every same-native-session/format candidate,including unusable anchors. No first/last-wins selection. */
    readonly nativeAnchorIds: readonly string[];
    /** Every equipment window containing the declared origin. Non-unique/overlapping results remain ambiguous. */
    readonly anchorIds: readonly string[];
    readonly nominalDurationSeconds: number | null;
    readonly nominalEndRawSeconds: number | null;
    readonly verifiedDurationSeconds: null;
    readonly competingChunks: readonly {
        readonly path: string;
        readonly chunkIndex: number;
    }[];
}
export interface PhilipsSessionReport {
    readonly kind: "philips-session-report";
    readonly source: Readonly<SourceIdentity>;
    readonly clock: {
        readonly model: "host-declared-shared-device-reported-seconds";
        readonly unit: "s";
        readonly epoch: null;
    };
    readonly scope: {
        readonly machinePath: string;
        readonly anchorPaths: readonly string[];
        readonly paths: readonly string[];
    };
    readonly files: readonly PhilipsSessionFile[];
    readonly anchors: readonly PhilipsSessionAnchor[];
    readonly associations: readonly PhilipsSessionAssociation[];
    /** Every selected byte/chunk was checked through strict EOF and every native close acknowledged. Does not assert unique association or physical/clinical validity. */
    readonly complete: true;
    readonly allDetailsAssociated: boolean;
    readonly counts: {
        readonly nativeBytes: number;
        readonly chunks: number;
        readonly reportRecords: number;
        readonly settings: number;
        readonly comparisons: number;
        readonly links: number;
    };
}
/** Internal card-pinned callbacks. Paths select existing host-owned handles,never remote filesystem names. */
export interface PhilipsSessionHost {
    readonly source: Readonly<SourceIdentity>;
    readonly inventory: readonly PhilipsCardItem[];
    sourceFor(path: string): Readonly<SourceIdentity>;
    open(path: string, signal: AbortSignal): Promise<OwnedFileInput>;
}
export interface PhilipsSessionsConnection {
    readonly closed: boolean;
    /** The complete selected report after all native file cleanup;available until close,including after the single read. */
    metadata(): PhilipsSessionReport;
    /** One finite report,then closed error. Shares the common getProfile/profile-stream demand cursor. */
    read(): Promise<PhilipsSessionReport>;
    /** Releases this connection's retained report reference. Native files already acknowledged cleanup before readiness. */
    close(): Promise<{
        readonly forced: false;
    }>;
}
export interface PhilipsSessionsDeviceOptions {
    readonly source: SourceIdentity;
    /** Trusted host collection callback;remote setup is undefined and cannot choose files,owners or clocks. */
    readonly load: (signal: AbortSignal) => Promise<PhilipsSessionReport>;
}
