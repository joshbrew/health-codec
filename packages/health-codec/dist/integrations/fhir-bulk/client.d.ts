import { type ClinicalHttpOptions, type ClinicalRequest } from "../fhir/http.js";
import { type FhirQuery } from "../fhir/client.js";
import { type FhirResourceType, type OperationOutcome } from "../fhir/r4.js";
import { type FhirNdjsonOptions, type FhirNdjsonRow } from "./ndjson.js";
export type FhirBulkProfile = "fhir-stu2" | "epic-group";
export interface FhirBulkOptions<P extends FhirBulkProfile = FhirBulkProfile> extends ClinicalHttpOptions {
    readonly baseUrl: string;
    /** Same approved tenant/client/scopes for kickoff, status, cleanup and explicitly authenticated files. Host owns refresh/rotation. */
    readonly getAccessToken: (signal: AbortSignal) => Promise<string>;
    /** Default standards GET subset; epic-group restricts kickoff to approved Group IDs and documented Epic parameters. */
    readonly profile?: P;
    /** Additional full path prefixes for job status/DELETE. Needed for Epic's sibling BulkRequest route. No arbitrary origins are trusted. */
    readonly allowedStatusBases?: readonly string[];
    /** Additional full path prefixes for file retrieval. This permission alone NEVER permits forwarding a bearer token. */
    readonly allowedFileBases?: readonly string[];
    /** Additional full path prefixes allowed to receive the same EHR bearer token when requiresAccessToken=true. */
    readonly allowedBearerFileBases?: readonly string[];
    /** Default 10000 file entries across output/deleted/error; maximum 100000. */
    readonly maxFiles?: number;
}
export type FhirBulkTarget = {
    readonly kind: "group";
    readonly id: string;
} | {
    readonly kind: "patient";
} | {
    readonly kind: "system";
};
export interface FhirBulkFilter {
    readonly type: FhirResourceType;
    readonly query: FhirQuery;
}
export interface FhirBulkStart {
    /** Explicit target required: system export is never the default. Group IDs are FHIR IDs, not MRNs. */
    readonly target: FhirBulkTarget;
    readonly types?: readonly FhirResourceType[];
    /** Native FHIR instant. Not available in the Epic profile. */
    readonly since?: string;
    /** Root-element selection; not available in the Epic profile. */
    readonly elements?: readonly string[];
    /** Each query is built from native search parameters, not an interpolated URL. Optional server feature; not an authorization/patient isolation boundary. */
    readonly typeFilters?: readonly FhirBulkFilter[];
    /** Exact host-approved parameter value, e.g. LatestProvenanceResources. No unsupported default is injected. */
    readonly includeAssociatedData?: string;
}
/** Epic's documented kickoff subset. Server release, resource, filter and group permissions still need site acceptance. */
export type EpicBulkStart = Omit<FhirBulkStart, "target" | "since" | "elements"> & {
    readonly target: {
        readonly kind: "group";
        readonly id: string;
    };
    readonly since?: never;
    readonly elements?: never;
};
export interface FhirBulkManifestFile<K extends FhirResourceType = FhirResourceType> {
    readonly type: K;
    readonly url: string;
    readonly count?: number;
    readonly [extension: string]: unknown;
}
export interface FhirBulkManifest {
    readonly transactionTime: string;
    readonly request: string;
    readonly requiresAccessToken: boolean;
    readonly output: readonly FhirBulkManifestFile[];
    readonly deleted?: readonly FhirBulkManifestFile<"Bundle">[];
    readonly error: readonly FhirBulkManifestFile<"OperationOutcome">[];
    readonly extension?: Readonly<Record<string, unknown>>;
    readonly [extension: string]: unknown;
}
export type FhirBulkFile<K extends FhirResourceType = FhirResourceType> = {
    [T in K]: {
        readonly type: T;
        readonly category: "output" | "deleted" | "error";
        readonly url: string;
        readonly count: number | undefined;
        /** Original manifest item; authorization uses an independent issued record, never mutated native fields. */
        readonly native: FhirBulkManifestFile<T>;
    };
}[K];
export interface FhirBulkComplete {
    readonly status: "complete";
    readonly data: FhirBulkManifest;
    readonly raw: FhirBulkManifest;
    readonly rawText: string;
    readonly expires: string | null;
    readonly files: {
        readonly output: readonly FhirBulkFile[];
        readonly deleted: readonly FhirBulkFile<"Bundle">[];
        readonly error: readonly FhirBulkFile<"OperationOutcome">[];
    };
}
export interface FhirBulkPending {
    readonly status: "pending" | "rate-limited";
    readonly retryAfterMs: number | null;
    /** Native header text, not parsed into an authoritative percentage. Can contain sensitive site context. */
    readonly progress: string | null;
    readonly outcome: OperationOutcome | undefined;
    readonly raw: Readonly<Record<string, unknown>> | null;
    readonly rawText: string;
}
export interface FhirBulkAcknowledgement {
    readonly status: number;
    readonly outcome: OperationOutcome | undefined;
    readonly raw: Readonly<Record<string, unknown>> | null;
    readonly rawText: string;
    readonly retryAfterMs: number | null;
}
export type FhirBulkStatus = FhirBulkComplete | FhirBulkPending;
export interface FhirBulkWait extends ClinicalRequest {
    /** Default 60 seconds, or 10 minutes for Epic. Inclusive range 100ms–30min; configure site-appropriate intervals. */
    readonly minPollMs?: number;
    /** Exponential backoff cap; default 30min. A longer server Retry-After is honored or fails the total deadline, never shortened. */
    readonly maxPollMs?: number;
    /** Default 100 requests; inclusive range 1–1000. No extra request or final sleep after exhaustion. */
    readonly maxPolls?: number;
    /** Default 24h; range 100ms–7 days. No automatic kickoff/restart or infinite polling. */
    readonly maxWaitMs?: number;
}
export interface FhirBulkResume {
    readonly statusUrl: string;
    readonly requestUrl: string;
}
export interface FhirBulkJob {
    readonly statusUrl: string;
    readonly requestUrl: string;
    /** Native kickoff acknowledgement; null for a trusted resumed job. */
    readonly kickoff: FhirBulkAcknowledgement | null;
    /** One explicit status request. Host scheduling should honor retryAfterMs; wait() implements bounded delay/backoff. */
    status(request?: ClinicalRequest): Promise<FhirBulkStatus>;
    /** Demand-only bounded polling with no idle timer. Aborting/closing ends the local wait, not the remote export job. */
    wait(request?: FhirBulkWait): Promise<FhirBulkComplete>;
    /** Only files issued to this job are accepted. Break/throw closes the response; resources and deletion/error files remain distinct. */
    read<K extends FhirResourceType>(file: FhirBulkFile<K>, options?: Omit<FhirNdjsonOptions, "resourceType"> & {
        readonly resourceType?: NoInfer<K>;
    } & ClinicalRequest): AsyncGenerator<FhirNdjsonRow<K>, void, unknown>;
    /** Explicit remote cancellation/cleanup at the status URL. Does not erase a chart or downloaded host copies. No automatic retry. */
    delete(request?: ClinicalRequest): Promise<FhirBulkAcknowledgement>;
    /** Abort local work and prevent new calls; no remote DELETE. */
    close(): void;
}
export interface FhirBulkClient<P extends FhirBulkProfile = FhirBulkProfile> {
    start(input: P extends "epic-group" ? EpicBulkStart : FhirBulkStart, request?: ClinicalRequest): Promise<FhirBulkJob>;
    /** Only restore a trusted host-persisted record bound to this tenant/account. This is not an untrusted-URL gateway. */
    resume(record: FhirBulkResume): FhirBulkJob;
    close(): void;
}
/** Independent R4 Bulk Data STU2 GET workflow and explicit Epic Group profile. No account/endpoint discovery, upload, hidden polling or file download starts at construction. */
export declare function createFhirBulkClient<P extends FhirBulkProfile = "fhir-stu2">(input: FhirBulkOptions<P>): FhirBulkClient<P>;
