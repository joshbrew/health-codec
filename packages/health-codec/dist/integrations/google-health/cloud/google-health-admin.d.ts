import type * as Native from './expected-google-health.js';
import type { CloudTypedClient, CloudSanitized } from '../../../cloud/types.js';
import type { GoogleHealthDataType } from './google-health.js';
import type { CloudContext, Json } from '../../../cloud/types.js';
export interface GoogleHealthSubscriberConfiguration {
    readonly endpointUri: string;
    readonly authorizationSecret: string;
    readonly configs: readonly {
        readonly dataTypes: readonly GoogleHealthDataType[];
        readonly policy: 'AUTOMATIC' | 'MANUAL';
    }[];
}
/** Separate project administrator credential. Each remote mutation requires an explicit call; never used at link/import. */
export declare function createGoogleHealthAdminClient(options: {
    readonly request: CloudContext['request'];
    readonly accessToken: string;
    readonly projectNumber: string;
}): CloudTypedClient<Readonly<{
    subscribers: Readonly<{
        list: (input?: {
            readonly pageSize?: number;
            readonly pageToken?: string;
        }) => Promise<Json>;
        create(value: string, c: GoogleHealthSubscriberConfiguration): Promise<Json>;
        update(value: string, c: GoogleHealthSubscriberConfiguration): Promise<Json>;
        remove: (value: string, force?: boolean) => Promise<Json>;
    }>;
    subscriptions: Readonly<{
        list(value: string, input?: {
            readonly pageSize?: number;
            readonly pageToken?: string;
            readonly healthUserId?: string;
        }): Promise<Json>;
        create(value: string, healthUserId: string, dataTypes: readonly GoogleHealthDataType[], subscriptionId?: string): Promise<Json>;
        update(value: string, subscriptionId: string, healthUserId: string, dataTypes: readonly GoogleHealthDataType[]): Promise<Json>;
        remove: (value: string, subscriptionId: string) => Promise<Json>;
    }>;
}>, {
    subscribers: {
        list: CloudSanitized<Native.GoogleHealthWireListSubscribersResponse, 'endpointAuthorization' | 'secret' | 'access_token' | 'refresh_token'>;
        create: CloudSanitized<Native.GoogleHealthWireSubscriber, 'endpointAuthorization' | 'secret'>;
        update: CloudSanitized<Native.GoogleHealthWireSubscriber, 'endpointAuthorization' | 'secret'>;
        remove: Native.GoogleHealthWireEmpty | null;
    };
    subscriptions: {
        list: Native.GoogleHealthWireListSubscriptionsResponse;
        create: Native.GoogleHealthWireSubscription;
        update: Native.GoogleHealthWireSubscription;
        remove: Native.GoogleHealthWireEmpty | null;
    };
}>;
