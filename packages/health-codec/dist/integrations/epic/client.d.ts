import { type FhirClientOptions } from "../fhir/client.js";
/** Epic standards-facing R4 read/search/history route. Supply the actual site's authorized service URL and host token workflow.
 * This is not a proprietary Epic API implementation, endpoint registry, App Orchard entitlement or live-tenant compatibility claim.
 */
export declare function createEpicFhirClient(options: FhirClientOptions): Readonly<{
    baseUrl: string;
    capabilities(request?: import("../fhir/http.js").ClinicalRequest): Promise<import("../fhir/client.js").FhirResponse<import("../fhir/r4.js").CapabilityStatement>>;
    read<K extends import("../fhir/r4.js").FhirResourceType>(type: K, id: string, request?: import("../fhir/http.js").ClinicalRequest): Promise<import("../fhir/client.js").FhirResponse<import("../fhir/r4.js").FhirResourceMap[K]>>;
    vread<K extends import("../fhir/r4.js").FhirResourceType>(type: K, id: string, versionId: string, request?: import("../fhir/http.js").ClinicalRequest): Promise<import("../fhir/client.js").FhirResponse<import("../fhir/r4.js").FhirResourceMap[K]>>;
    search: <K extends import("../fhir/r4.js").FhirResourceType>(type: K, query?: import("../fhir/client.js").FhirQuery, request?: import("../fhir/http.js").ClinicalRequest) => Promise<import("../fhir/client.js").FhirSearchResult<K>>;
    next: <K extends import("../fhir/r4.js").FhirResourceType>(page: import("../fhir/client.js").FhirSearchResult<K>, request?: import("../fhir/http.js").ClinicalRequest) => Promise<import("../fhir/client.js").FhirSearchResult<K> | null>;
    searchPages<K extends import("../fhir/r4.js").FhirResourceType>(type: K, query?: import("../fhir/client.js").FhirQuery, request?: import("../fhir/http.js").ClinicalRequest & {
        readonly maxPages?: number;
    }): AsyncGenerator<import("../fhir/client.js").FhirSearchResult<K>>;
    history(type: import("../fhir/r4.js").FhirResourceType, id?: string, query?: import("../fhir/client.js").FhirQuery, request?: import("../fhir/http.js").ClinicalRequest): Promise<import("../fhir/client.js").FhirResponse<import("../fhir/r4.js").Bundle>>;
    close: () => void;
}>;
