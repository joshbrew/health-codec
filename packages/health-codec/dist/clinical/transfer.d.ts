import { FhirError, type ClinicalRequest, type ClinicalHttpOptions } from "../integrations/fhir/http.js";
/** Canonical bounded clinical response ownership. JSON, NDJSON and binary protocol parsers stay in their integrations; transport handles tokens, deadlines, cancellation and concurrency. */
export declare function clinicalTransfer(options: ClinicalHttpOptions, Failure?: new (code: FhirError["code"], status?: number) => FhirError): Readonly<{
    signal: AbortSignal;
    close(): void;
    open(url: URL, init: {
        method: string;
        accept: string;
        authorize?: (signal: AbortSignal) => Promise<string>;
        prefer?: string;
    }, request?: ClinicalRequest, stream?: boolean): Promise<{
        response: Response;
        read: () => Promise<ReadableStreamReadResult<Uint8Array<ArrayBufferLike>>>;
        dispose: () => void;
        check: () => void;
    }>;
}>;
