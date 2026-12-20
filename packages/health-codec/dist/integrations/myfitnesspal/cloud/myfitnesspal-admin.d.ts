import type { MyFitnessPalClientOptions } from './myfitnesspal.js';
import type { MyFitnessPalItems, MyFitnessPalSubscription, MyFitnessPalNotification } from './myfitnesspal-models.js';
export interface MyFitnessPalAdminOptions extends MyFitnessPalClientOptions {
    readonly clientSecret: string;
    readonly refreshToken?: string;
    readonly authorize: (action: Readonly<{
        operation: 'revoke-token' | 'create-subscriptions' | 'delete-subscription';
        providerUserId: string;
        subscriptionId?: string;
    }>) => void | Promise<void>;
}
/** Explicit host actions only. Neither construction nor normal data polling invokes these writes. */
export declare function createMyFitnessPalAdminClient(options: MyFitnessPalAdminOptions): Readonly<{
    revokeToken(hint?: 'access_token' | 'refresh_token'): Promise<void>;
    createSubscriptions(): Promise<MyFitnessPalItems<MyFitnessPalSubscription>>;
    deleteSubscription(subscriptionId: string): Promise<void>;
}>;
export interface MyFitnessPalNotificationHint {
    readonly verified: false;
    readonly providerUserId: string;
    readonly itemType: string;
    readonly path: string;
    readonly query: Readonly<Record<string, string>>;
    readonly raw: MyFitnessPalNotification;
}
/** Published callbacks have no signature/replay contract. These are untrusted routing hints, never engine mutations. */
export declare function parseMyFitnessPalNotifications(input: Uint8Array, options?: {
    readonly maxBytes?: number;
    readonly maxItems?: number;
}): readonly MyFitnessPalNotificationHint[];
