import { type ClinicalRequest, type ClinicalHttpOptions } from "./http.js";
import { type FhirResourceMap, type FhirResourceType, type Bundle, type CapabilityStatement } from "./r4.js";
export type FhirQuery = Readonly<Record<string, string | number | boolean | readonly (string | number | boolean)[] | undefined>>;
export interface FhirResponse<T> {
    readonly data: T;
    /** The same complete parsed resource, including extensions/native fields. No field stripping or inferred clinical normalization. */
    readonly raw: T;
    /** Exact UTF8 JSON, retaining decimal lexemes that JS numbers cannot represent exactly. Includes sensitive clinical content; never logged by the library. */
    readonly rawText: string;
    readonly status: number;
    readonly etag: string | null;
    readonly lastModified: string | null;
}
export type FhirSearchResult<K extends FhirResourceType> = FhirResponse<Bundle> & {
    /** Matching requested resource types only. Included resources/outcomes stay in the complete original Bundle. */
    readonly matches: readonly FhirResourceMap[K][];
};
export interface FhirClientOptions extends ClinicalHttpOptions {
    /** Explicit authorized clinic/EHR FHIR R4 service base. No registry lookup, guessed tenant or account selection. */
    readonly baseUrl: string;
    /** Host-owned OAuth state/refresh. Called once per request; a rejected provider never falls back to anonymous or retries. */
    readonly getAccessToken?: (signal: AbortSignal) => Promise<string>;
}
export declare function fhirId(value: string): string;
export declare function fhirQuery(input?: FhirQuery): URLSearchParams;
/** Independent bounded read/search/history client for R4 JSON. This is not a profile/terminology/clinical conformance validator. */
export declare function createFhirClient(options: FhirClientOptions): Readonly<{
    baseUrl: string;
    /** GET metadata, retaining the complete CapabilityStatement. Explicitly rejects non-R4 servers rather than silently using another version. */
    capabilities(request?: ClinicalRequest): Promise<FhirResponse<CapabilityStatement>>;
    /** Typed native resource read. Reference traversal, embedded XHTML execution and attachment downloads are never automatic. */
    read<K extends FhirResourceType>(type: K, id: string, request?: ClinicalRequest): Promise<FhirResponse<FhirResourceMap[K]>>;
    /** Version-specific read; IDs are validated independently and cannot escape the service path. */
    vread<K extends FhirResourceType>(type: K, id: string, versionId: string, request?: ClinicalRequest): Promise<FhirResponse<FhirResourceMap[K]>>;
    search: <K extends FhirResourceType>(type: K, query?: FhirQuery, request?: ClinicalRequest) => Promise<FhirSearchResult<K>>;
    next: <K extends FhirResourceType>(page: FhirSearchResult<K>, request?: ClinicalRequest) => Promise<FhirSearchResult<K> | null>;
    /** Demand-driven bounded pagination. Server next-links must stay within this exact service base; cycles fail instead of looping forever. */
    searchPages<K extends FhirResourceType>(type: K, query?: FhirQuery, request?: ClinicalRequest & {
        readonly maxPages?: number;
    }): AsyncGenerator<FhirSearchResult<K>>;
    /** Instance/type history; complete native history Bundle, including deleted-resource response entries. */
    history(type: FhirResourceType, id?: string, query?: FhirQuery, request?: ClinicalRequest): Promise<FhirResponse<Bundle>>;
    close: () => void;
}>;
export type FhirClient = ReturnType<typeof createFhirClient>;
