import { FhirError, type ClinicalHttpOptions } from "../fhir/http.js";
import type { OperationOutcome } from "../fhir/r4.js";
export declare class FhirBulkError extends FhirError {
    readonly retryAfterMs: number | null;
    constructor(code: FhirError["code"], status?: number, outcome?: OperationOutcome, retryAfterMs?: number | null);
}
/** Seconds or HTTP-date. Never shorten a server delay; impossible/invalid values fail instead of causing an immediate retry. */
export declare function bulkRetryAfter(value: string | null, now?: number): number | null;
export declare function bulkTransport(options: ClinicalHttpOptions): Readonly<{
    signal: AbortSignal;
    close: () => void;
    open(url: URL, init: {
        method: string;
        accept: string;
        authorize?: (signal: AbortSignal) => Promise<string>;
        prefer?: string;
    }, request?: import("../fhir/http.js").ClinicalRequest | undefined, stream?: boolean | undefined): Promise<{
        response: Response;
        read: () => Promise<ReadableStreamReadResult<Uint8Array<ArrayBufferLike>>>;
        dispose: () => void;
        check: () => void;
        json(): Promise<{
            data: null;
            rawText: string;
        } | {
            data: Record<string, unknown>;
            rawText: string;
        }>;
    }>;
}>;
