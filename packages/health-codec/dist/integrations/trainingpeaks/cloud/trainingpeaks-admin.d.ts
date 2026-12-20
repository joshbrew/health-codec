import type { CloudTypedClient } from '../../../cloud/types.js';
import type { CloudContext, Json } from '../../../cloud/types.js';
/** Native upload-processing status. IDs can be lossless decimal strings; StrengthWorkoutIds is documented by V4 only.
 * @see https://github.com/TrainingPeaks/PartnersAPI/wiki/V4-File-Upload
 * @see https://github.com/TrainingPeaks/PartnersAPI/wiki/File-Upload-Asynchronous
 */
export interface TrainingPeaksFileStatus {
    readonly [field: string]: unknown;
    readonly Completed?: boolean;
    readonly Status?: string;
    readonly WorkoutIds?: readonly (number | `${bigint}`)[];
    readonly StrengthWorkoutIds?: readonly (number | `${bigint}`)[];
}
/** Expected subscription after the client removes WebhookUrl/credential fields. CreatedOn retains its upstream offset-qualified instant.
 * @see https://github.com/TrainingPeaks/PartnersAPI/wiki/Webhook-Create-Subscription
 */
export interface TrainingPeaksSubscriptionResult {
    readonly [field: string]: unknown;
    readonly Id?: string;
    readonly AthleteId?: number | `${bigint}`;
    readonly EventType?: 'workout-created' | 'workout-updated' | 'workout-deleted' | (string & {});
    readonly Active?: boolean;
    readonly CreatedBy?: number | `${bigint}`;
    readonly CreatedOn?: string;
}
type EventType = 'workout-created' | 'workout-updated' | 'workout-deleted';
/** Separate explicit remote subscription writes. Host must prove the user's role, consent and subscription ownership. */
export declare function createTrainingPeaksSubscriptionAdmin(options: {
    readonly request: CloudContext['request'];
    readonly accessToken: string;
    readonly environment: 'sandbox' | 'production';
    readonly grantedScopes: readonly string[];
    readonly athleteId: string;
    readonly authorize: (action: 'create' | 'update' | 'remove', athleteId: string, subscriptionId?: string) => void | Promise<void>;
}): CloudTypedClient<Readonly<{
    create: (eventType: EventType, webhookUrl: string) => Promise<Json>;
    update: (subscriptionId: string, input: {
        readonly eventType: EventType;
        readonly webhookUrl: string;
        readonly active: boolean;
    }) => Promise<Json>;
    remove: (subscriptionId: string) => Promise<Json>;
}>, {
    create: TrainingPeaksSubscriptionResult;
    update: TrainingPeaksSubscriptionResult;
}>;
/** Reads existing uploads only. file:write is an upstream requirement; no upload method is exposed. */
export declare function createTrainingPeaksUploadLogClient(options: {
    readonly request: CloudContext['request'];
    readonly accessToken: string;
    readonly environment: 'sandbox' | 'production';
    readonly grantedScopes: readonly string[];
    readonly authorize: (trackingId: string) => void | Promise<void>;
}): Readonly<{
    status(trackingId: string, version?: 3 | 4): Promise<TrainingPeaksFileStatus & Json>;
}>;
export {};
