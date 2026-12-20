import type { GoogleHealthDataType } from './google-health.js';
import type { CloudWebhook, Json } from '../../../cloud/types.js';
export declare const googleHealthWebhookKeysetUrl = "https://www.gstatic.com/googlehealthapi/webhooks/webhooks_public_keyset.json";
export interface GoogleHealthNotificationHint {
    readonly healthUserId: string;
    readonly dataType: GoogleHealthDataType;
    readonly operation: 'UPSERT' | 'DELETE';
    readonly subscriptionName: string;
    readonly recordId?: string;
    readonly intervals: readonly Json[];
    readonly raw: Json;
}
export interface GoogleHealthWebhookVerifierOptions {
    /** Host fetched from googleHealthWebhookKeysetUrl over bounded HTTPS. Never accept callback-supplied keys. */
    readonly keyset: Json;
    readonly keysetExpiresAtMs: number;
    readonly authorizationSecrets: readonly string[];
    readonly subscriptionNames: readonly string[];
    readonly maxBodyBytes?: number;
    readonly now?: () => number;
}
/** Built-in Web Crypto implements the documented Tink ECDSA P-256/SHA-256 prefix+DER protocol, no Tink dependency. */
export declare function createGoogleHealthWebhookVerifier(options: GoogleHealthWebhookVerifierOptions): Promise<Readonly<{
    verify(input: CloudWebhook): Promise<{
        readonly kind: 'verification';
    } | {
        readonly kind: 'notifications';
        readonly fingerprint: string;
        readonly signedFreshness: false;
        readonly hints: readonly GoogleHealthNotificationHint[];
    }>;
}>>;
