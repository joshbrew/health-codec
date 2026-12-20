import type { CloudWebhook, VerifiedCloudEvent } from "../../../cloud/types.js";
import type { AirthingsWebhookType, AirthingsWebhookHint } from "./push-types.js";
export interface AirthingsWebhookOptions {
    /** Native authorized upstream membership,not an app participant ID. */
    readonly accountId: string;
    /** Exact observed dashboard configuration source URL. It is compared,never fetched. */
    readonly source: string;
    readonly serialNumbers: readonly string[];
    readonly headerName: string;
    readonly secret: string;
    /** Existing Business provider metric names,chosen by the host. No event payload is admitted as a health record. */
    readonly metricsByEventType: Readonly<Partial<Record<AirthingsWebhookType, readonly string[]>>>;
    /** Reconciliation requires an explicit UTC offset in envelope.time;default15minutes old and60seconds future tolerance. */
    readonly maximumAgeMs?: number;
    readonly futureSkewMs?: number;
}
/** Native static-header authentication,not an invented HMAC signature. Separate authenticated hints from freshness-checked REST reconciliation. */
export declare function createAirthingsWebhookVerifier(input: AirthingsWebhookOptions): Readonly<{
    verify: (input: CloudWebhook) => Promise<AirthingsWebhookHint>;
    /** Attach to the selected Business provider's verifyWebhook. Durable engine dedup/quotas apply;only fixed host metrics are re-read. */
    verifyForReconciliation(input: CloudWebhook & {
        readonly nowMs: number;
        readonly signal: AbortSignal;
    }): Promise<VerifiedCloudEvent>;
}>;
