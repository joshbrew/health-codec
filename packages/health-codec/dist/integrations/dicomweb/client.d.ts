import { FhirError, type ClinicalHttpOptions, type ClinicalRequest } from "../fhir/http.js";
import { type DicomDataset, type DicomVr, type DicomJsonOptions } from "./model.js";
import { type DicomMultipartPart, type DicomMultipartOptions } from "./multipart.js";
export interface DicomStatusReport {
    readonly contentType: string | null;
    readonly bytes: Uint8Array;
    readonly text: string | null;
}
/** Stable data-free message; optional native status-report bytes/text must not be logged automatically. */
export declare class DicomWebError extends FhirError {
    readonly report?: DicomStatusReport | undefined;
    constructor(code: FhirError["code"], status?: number, report?: DicomStatusReport | undefined);
}
export interface DicomWebOptions extends ClinicalHttpOptions, DicomJsonOptions {
    /** DICOM JSON budget: default 1 MiB, configurable 1 KiB–64 MiB. Binary bodies use separate retrieval limits. */
    readonly maxResponseBytes?: number;
    readonly baseUrl: string;
    /** Optional only for host-approved anonymous/synthetic endpoints. Rejecting this provider never falls back to anonymous. */
    readonly getAccessToken?: (signal: AbortSignal) => Promise<string>;
    /** Additional full prefixes permitted for explicit issued BulkDataURI reads. Does not grant token forwarding. */
    readonly allowedBulkDataBases?: readonly string[];
    /** Additional prefixes permitted to receive this service's bearer token; download approval is also required. */
    readonly allowedBearerBulkDataBases?: readonly string[];
}
export interface DicomMatch {
    readonly PatientID?: string;
    readonly PatientName?: string;
    readonly StudyDate?: string;
    readonly StudyTime?: string;
    readonly AccessionNumber?: string;
    readonly ModalitiesInStudy?: string;
    readonly Modality?: string;
    readonly StudyInstanceUID?: string;
    readonly SeriesInstanceUID?: string;
    readonly SOPInstanceUID?: string;
    readonly SOPClassUID?: string;
    /** Native tag/keyword or dotted sequence path. No private dictionary or matching semantics are inferred. */
    readonly [attribute: string]: string | undefined;
}
export interface DicomSearchQuery {
    readonly match?: DicomMatch;
    readonly include?: "all" | readonly string[];
    /** Default 100; maximum 10000. One page only; offset is explicit and server warnings survive. */
    readonly limit?: number;
    readonly offset?: number;
    readonly fuzzyMatching?: boolean;
    readonly emptyValueMatching?: boolean;
    readonly multipleValueMatching?: boolean;
}
export interface DicomSeriesPath {
    readonly studyUid: string;
    readonly seriesUid: string;
}
export interface DicomInstancePath extends DicomSeriesPath {
    readonly instanceUid: string;
}
export interface DicomBulkReference {
    readonly uri: string;
    readonly vr: DicomVr;
    /** Dataset index, then tag/sequence-item path; no patient matching. */ readonly path: readonly (string | number)[];
}
export interface DicomJsonResult {
    readonly data: readonly DicomDataset[];
    readonly raw: readonly DicomDataset[];
    /** Exact original JSON; parsed numbers follow JS precision. Empty for legacy 204 responses. */
    readonly rawText: string;
    readonly status: 200 | 204 | 206;
    readonly warning: string | null;
    /** Native Fetch-exposed HTTP headers, normalized to lowercase. No report/attachment URI is followed automatically. */
    readonly responseHeaders: Readonly<Record<string, string>>;
    /** Issued references only; obtaining metadata never downloads their bodies. */
    readonly bulkData: readonly DicomBulkReference[];
}
export interface DicomRetrieveOptions extends ClinicalRequest, DicomMultipartOptions {
    /** Explicit syntax UID or '*'. No syntax/endianness is guessed from the requested setting. */
    readonly transferSyntax?: string;
}
export interface DicomFrameOptions extends DicomRetrieveOptions {
    /** Native media type, e.g. application/octet-stream or image/jpeg. It is a request, not an image decoder or transfer-syntax validator. */
    readonly mediaType?: string;
}
export interface DicomRetrievedPart extends DicomMultipartPart {
    readonly responseStatus: 200 | 206;
    readonly warning: string | null;
    readonly contentType: string;
    readonly transferSyntax: string | null;
    readonly contentLocation: string | null;
    readonly responseContentType: string;
    readonly responseHeaders: Readonly<Record<string, string>>;
}
export interface DicomWebClient {
    readonly search: {
        studies(query?: DicomSearchQuery, request?: ClinicalRequest): Promise<DicomJsonResult>;
        series(scope?: {
            readonly studyUid?: string;
        }, query?: DicomSearchQuery, request?: ClinicalRequest): Promise<DicomJsonResult>;
        instances(scope?: {
            readonly studyUid?: string;
            readonly seriesUid?: string;
        }, query?: DicomSearchQuery, request?: ClinicalRequest): Promise<DicomJsonResult>;
    };
    readonly metadata: {
        study(studyUid: string, request?: ClinicalRequest): Promise<DicomJsonResult>;
        series(path: DicomSeriesPath, request?: ClinicalRequest): Promise<DicomJsonResult>;
        instance(path: DicomInstancePath, request?: ClinicalRequest): Promise<DicomJsonResult>;
    };
    readonly retrieve: {
        study(studyUid: string, options?: DicomRetrieveOptions): AsyncGenerator<DicomRetrievedPart, void, unknown>;
        series(path: DicomSeriesPath, options?: DicomRetrieveOptions): AsyncGenerator<DicomRetrievedPart, void, unknown>;
        instance(path: DicomInstancePath, options?: DicomRetrieveOptions): AsyncGenerator<DicomRetrievedPart, void, unknown>;
        /** 1-based, strictly increasing unique frame numbers. A returned part can encode several frames; no positional part-to-frame mapping is inferred. */
        frames(path: DicomInstancePath, frames: readonly number[], options?: DicomFrameOptions): AsyncGenerator<DicomRetrievedPart, void, unknown>;
        /** Explicit token policy: metadata alone cannot determine whether a URI is signed or bearer-protected. Only same-client issued references are accepted. */
        bulkData(reference: DicomBulkReference, options: {
            readonly authorization: "bearer" | "none";
        } & DicomFrameOptions): AsyncGenerator<DicomRetrievedPart, void, unknown>;
    };
    close(): void;
}
export declare function dicomSearchQuery(query?: DicomSearchQuery): URLSearchParams;
/** Read-only native QIDO-RS / WADO-RS. No PACS discovery, STOW write, DIMSE connection, rendering or automatic reference traversal. */
export declare function createDicomWebClient(input: DicomWebOptions): DicomWebClient;
