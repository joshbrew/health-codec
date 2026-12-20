import type { WhoopWireResponses } from './expected-whoop.js';
export type * from './expected-whoop.js';
import type { CloudContext, CloudRequest, Json } from '../../../cloud/types.js';
type Obj = {
    [key: string]: Json;
};
export interface WhoopPartnerOptions {
    readonly clientId: string;
    readonly clientSecret: string;
    readonly request: CloudContext['request'];
    /** Separate contract for binary content: host MUST enforce origin, streaming limit, deadline, quotas, no redirects/cookies. */
    readonly requestBytes?: (request: CloudRequest & {
        readonly maxResponseBytes: number;
    }) => Promise<{
        readonly bytes: Uint8Array;
        readonly contentType: string;
    }>;
    /** Both before access and before returning data; bind the selected resource to the authorized partner/patient. Throw to deny. */
    readonly authorize: (access: {
        readonly kind: 'requisition' | 'service-request' | 'document' | 'document-content';
        readonly id: string;
        readonly resource?: Json;
    }) => void | Promise<void>;
    readonly maxDocumentBytes?: number;
    readonly clock?: () => number;
}
/** Contracted healthcare-partner reads, independent from consumer grants and participant routing. No timers or automatic uploads. */
export declare function createWhoopPartnerReadClient(options: WhoopPartnerOptions): Readonly<{
    requisition: (id: string) => Promise<WhoopWireResponses['getLabRequisitionById'] & Obj>;
    serviceRequest: (id: string) => Promise<WhoopWireResponses['getServiceRequestById'] & Obj>;
    document: (id: string) => Promise<WhoopWireResponses['getDocumentById'] & Obj>;
    downloadDocument: (id: string) => Promise<{
        bytes: Uint8Array;
        contentType: string;
    }>;
    close(): void;
}>;
/** Partner signing differs from consumer webhooks. No signed timestamp/event ID exists; the host must durably deduplicate/authorize before acknowledgement. */
export declare function verifyWhoopPartnerWebhook(input: {
    readonly signingSecret: string;
    readonly signature: string;
    readonly body: Uint8Array;
}): Promise<{
    id: string;
    resourceId: string;
    eventType: 'lab_requisition.created' | 'clinical_report_review.requested';
    data: Obj;
}>;
