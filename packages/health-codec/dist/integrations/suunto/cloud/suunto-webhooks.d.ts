import type { CloudWebhook, Json } from '../../../cloud/types.js';
export interface SuuntoNotificationHint {
    readonly type: 'WORKOUT_CREATED' | 'ROUTE_CREATED' | 'SUUNTO_247_ACTIVITY_CREATED' | 'SUUNTO_247_SLEEP_CREATED' | 'SUUNTO_247_RECOVERY_CREATED';
    readonly providerUserId: string;
    readonly metric: 'workouts' | 'routes' | 'activity' | 'sleep' | 'recovery';
    readonly objectId?: string;
    readonly legacyWorkoutId?: string;
    readonly sampleRangeMs?: {
        readonly first: number;
        readonly last: number;
    };
    readonly fingerprint: string;
    readonly signedFreshness: false;
    readonly hintOnly: true;
    /** Owned, bounded event snapshot for transient diagnostics. Never inject directly as a health record. */
    readonly raw: Json;
}
/** HMAC authenticates the exact bytes; upstream documents no signed event ID/timestamp or deletion event. */
export declare function createSuuntoWebhookVerifier(options: {
    readonly notificationSecret: string;
    readonly maxBodyBytes?: number;
}): Promise<Readonly<{
    verify(input: CloudWebhook): Promise<SuuntoNotificationHint>;
}>>;
