import type { RideWithGpsWireResponses } from './expected-ridewithgps.js';
export type * from './expected-ridewithgps.js';
import { rideWithGpsRoutes } from './ridewithgps-routes.js';
import type { RideWithGpsOperation, RideWithGpsParameters } from './ridewithgps-routes.js';
import type { CloudContext, CloudProvider, CloudRatePolicy, CloudResponse, Json } from '../../../cloud/types.js';
export { rideWithGpsRoutes };
export type { RideWithGpsOperation, RideWithGpsParameters };
export declare const rideWithGpsScopes: readonly string[];
export declare const rideWithGpsRedactedKeys: readonly string[];
/** Native fields are not converted. Course-point t is a cue string; trip-point t is Unix seconds. */
export declare const rideWithGpsTrackUnits: Readonly<{
    trip: Readonly<{
        x: "longitude degrees";
        y: "latitude degrees";
        d: "metres";
        e: "metres";
        t: "Unix seconds";
        s: "km/h";
        T: "degrees Celsius";
        h: "bpm";
        c: "rpm";
        p: "watts";
        pb: "percent L/R";
        lap: "boolean";
        k: "exclude-from-metrics boolean";
        m: "user-modified boolean";
    }>;
    route: Readonly<{
        x: "longitude degrees";
        y: "latitude degrees";
        d: "metres";
        e: "metres";
        S: "surface enum";
        R: "highway enum";
    }>;
    course: Readonly<{
        x: "longitude degrees";
        y: "latitude degrees";
        d: "metres";
        i: "track index string";
        t: "cue type string";
        n: "cue text";
        _e: "user-edited boolean";
    }>;
}>;
export type RideWithGpsAuthentication = {
    readonly kind: 'basic';
    readonly apiKey: string;
    readonly authToken: string;
} | {
    readonly kind: 'oauth2';
    readonly accessToken: string;
};
export interface RideWithGpsClientOptions {
    readonly request: CloudContext['request'];
    readonly authentication: RideWithGpsAuthentication;
    readonly providerUserId?: string;
    /** Explicit host policy for visible/shared assets; never enabled by a raw URL or pinned author. Default owned. */
    readonly assetAccess?: 'owned' | 'visible';
    readonly organizationContent?: boolean;
}
/** Complete raw envelopes. The host enforces bounded origin/quota/deadline/no-cookie/no-redirect transport. */
export declare function createRideWithGpsDataClient(options: RideWithGpsClientOptions): Readonly<{
    read: <K extends RideWithGpsOperation>(operation: K, input: RideWithGpsParameters[K]) => Promise<CloudResponse<RideWithGpsWireResponses[K] & Json>>;
    user: () => Promise<{
        readonly [field: string]: unknown;
        readonly user: import("./expected-ridewithgps.js").RideWithGpsWireUserSummary;
    } & Json>;
    sync: (since: string, assets?: 'routes' | 'trips' | 'routes,trips') => Promise<{
        readonly [field: string]: unknown;
        readonly items: readonly ({
            readonly [field: string]: unknown;
            readonly "item_type": "route" | "trip" | (string & {});
            readonly "item_id": number | `${bigint}`;
            readonly "item_user_id": number | `${bigint}`;
            readonly "item_url": string;
            readonly "action": "created" | "updated" | "deleted" | "added" | "removed" | (string & {});
            readonly "datetime": string;
            readonly "collection"?: ({
                readonly [field: string]: unknown;
                readonly "id"?: number | `${bigint}`;
                readonly "type"?: string;
                readonly "name"?: string;
                readonly "url"?: string;
            }) | null;
        })[];
        readonly meta: {
            readonly [field: string]: unknown;
            readonly "rwgps_datetime": string;
            readonly "next_sync_url": string;
        };
    } & Json>;
    routes: Readonly<{
        list: (input?: RideWithGpsParameters['listRoutes']) => Promise<{
            readonly [field: string]: unknown;
            readonly routes: readonly (import("./expected-ridewithgps.js").RideWithGpsWireRouteSummary)[];
            readonly meta: {
                readonly [field: string]: unknown;
                readonly "pagination": import("./expected-ridewithgps.js").RideWithGpsWirePaginationMeta;
            };
        } & Json>;
        get: (value: string | number) => Promise<{
            readonly [field: string]: unknown;
            readonly route: import("./expected-ridewithgps.js").RideWithGpsWireRoute;
        } & Json>;
        polyline: (value: string | number) => Promise<{
            readonly [field: string]: unknown;
            readonly polyline: import("./expected-ridewithgps.js").RideWithGpsWirePolyline;
        } & Json>;
    }>;
    trips: Readonly<{
        list: (input?: RideWithGpsParameters['listTrips']) => Promise<{
            readonly [field: string]: unknown;
            readonly trips: readonly (import("./expected-ridewithgps.js").RideWithGpsWireTripSummary)[];
            readonly meta: {
                readonly [field: string]: unknown;
                readonly "pagination": import("./expected-ridewithgps.js").RideWithGpsWirePaginationMeta;
            };
        } & Json>;
        get: (value: string | number) => Promise<{
            readonly [field: string]: unknown;
            readonly trip: import("./expected-ridewithgps.js").RideWithGpsWireTrip;
        } & Json>;
        polyline: (value: string | number) => Promise<{
            readonly [field: string]: unknown;
            readonly polyline: import("./expected-ridewithgps.js").RideWithGpsWirePolyline;
        } & Json>;
    }>;
    collections: Readonly<{
        list: (input?: RideWithGpsParameters['listCollections']) => Promise<{
            readonly [field: string]: unknown;
            readonly collections: readonly (import("./expected-ridewithgps.js").RideWithGpsWireCollectionSummary)[];
        } & Json>;
        get: (value: string | number) => Promise<{
            readonly [field: string]: unknown;
            readonly collection: import("./expected-ridewithgps.js").RideWithGpsWireCollection;
        } & Json>;
        pinned: () => Promise<{
            readonly [field: string]: unknown;
            readonly collection: import("./expected-ridewithgps.js").RideWithGpsWireCollection;
        } & Json>;
    }>;
    events: Readonly<{
        list: (input?: RideWithGpsParameters['listEvents']) => Promise<{
            readonly [field: string]: unknown;
            readonly events?: readonly (import("./expected-ridewithgps.js").RideWithGpsWireEventSummary)[];
            readonly meta?: {
                readonly [field: string]: unknown;
                readonly "pagination": import("./expected-ridewithgps.js").RideWithGpsWirePaginationMeta;
            };
        } & Json>;
        get: (value: string | number) => Promise<{
            readonly [field: string]: unknown;
            readonly event?: import("./expected-ridewithgps.js").RideWithGpsWireEvent;
        } & Json>;
    }>;
    experiences: Readonly<{
        list: (input?: RideWithGpsParameters['listExperiences']) => Promise<{
            readonly [field: string]: unknown;
            readonly experiences: readonly (import("./expected-ridewithgps.js").RideWithGpsWireExperienceSummary)[];
            readonly meta: {
                readonly [field: string]: unknown;
                readonly "pagination": import("./expected-ridewithgps.js").RideWithGpsWirePaginationMeta;
            };
        } & Json>;
        get: (value: string | number) => Promise<{
            readonly [field: string]: unknown;
            readonly experience: import("./expected-ridewithgps.js").RideWithGpsWireExperience;
        } & Json>;
        guidePages: (experienceId: string | number) => Promise<{
            readonly [field: string]: unknown;
            readonly guide_pages: readonly (import("./expected-ridewithgps.js").RideWithGpsWireExperienceGuidePage)[];
        } & Json>;
        packages: (experienceId: string | number, input?: Omit<RideWithGpsParameters['listExperiencePackages'], 'experience_id'>) => Promise<{
            readonly [field: string]: unknown;
            readonly packages: readonly (import("./expected-ridewithgps.js").RideWithGpsWireExperiencePackage)[];
            readonly meta: {
                readonly [field: string]: unknown;
                readonly "pagination": import("./expected-ridewithgps.js").RideWithGpsWirePaginationMeta;
            };
        } & Json>;
    }>;
    pointsOfInterest: Readonly<{
        list: (input?: RideWithGpsParameters['listPointsOfInterest']) => Promise<{
            readonly [field: string]: unknown;
            readonly points_of_interest?: readonly (import("./expected-ridewithgps.js").RideWithGpsWirePointOfInterestSummary)[];
            readonly meta?: {
                readonly [field: string]: unknown;
                readonly "pagination": import("./expected-ridewithgps.js").RideWithGpsWirePaginationMeta;
            };
        } & Json>;
        get: (value: string | number) => Promise<{
            readonly [field: string]: unknown;
            readonly point_of_interest?: import("./expected-ridewithgps.js").RideWithGpsWirePointOfInterest;
        } & Json>;
    }>;
    task: (value: string | number) => Promise<{
        readonly [field: string]: unknown;
        readonly task: import("./expected-ridewithgps.js").RideWithGpsWireTask;
    } & Json>;
}>;
export interface RideWithGpsBytesRequest {
    readonly url: string;
    readonly headers: Readonly<Record<string, string>>;
    readonly maxResponseBytes: number;
}
export interface RideWithGpsBytesResponse {
    readonly bytes: Uint8Array;
    readonly contentType: string;
}
export declare function createRideWithGpsFileClient(options: RideWithGpsClientOptions & {
    readonly requestBytes: (input: RideWithGpsBytesRequest) => Promise<RideWithGpsBytesResponse>;
    readonly maxResponseBytes?: number;
}): Readonly<{
    download(kind: 'route' | 'trip', value: string | number, format: 'gpx' | 'tcx' | 'fit' | 'kml', privacyCode?: string): Promise<{
        format: "fit" | "gpx" | "kml" | "tcx";
        bytes: Uint8Array<ArrayBuffer>;
        contentType: string;
    }>;
}>;
/** Separate explicit remote revocation; never triggered by import, local disconnect or a callback. */
export declare function revokeRideWithGpsAccess(options: {
    readonly request: CloudContext['request'];
    readonly clientId: string;
    readonly clientSecret: string;
    readonly accessToken: string;
}): Promise<void>;
export type RideWithGpsProviderAuthentication = {
    readonly kind: 'personal-token';
    readonly apiKey: string;
} | {
    readonly kind: 'oauth2';
    readonly clientId: string;
    readonly clientSecret: string;
    readonly redirectUri: string;
};
export interface RideWithGpsProviderOptions {
    readonly id?: string;
    readonly authentication: RideWithGpsProviderAuthentication;
    readonly pageSize?: number;
    readonly maxPagesPerCycle?: number;
    readonly maxSyncChanges?: number;
    readonly minimumSyncIntervalMs?: number;
    readonly fullReconciliationMs?: number;
    readonly syncOverlapMs?: number;
    readonly rate?: CloudRatePolicy;
    /** Only an actual entitled organization account can use experiences/POIs. No member, guest, code or message management. */
    readonly organizationContent?: boolean;
}
/** Six own-account branches, plus two explicitly enabled organization branches. */
export declare function createRideWithGpsProvider(options: RideWithGpsProviderOptions): CloudProvider;
export interface RideWithGpsWebhookHint {
    readonly actorUserId: string;
    readonly itemOwnerUserId: string;
    readonly itemType: 'route' | 'trip';
    readonly itemId: string;
    readonly action: 'created' | 'updated' | 'deleted' | 'added' | 'removed';
    readonly collection: Json;
}
/** HMAC authenticity only. Upstream provides no timestamp/event ID; host replay control and fresh reads remain required. */
export declare function verifyRideWithGpsWebhook(input: {
    readonly body: Uint8Array;
    readonly headers: Readonly<Record<string, string>>;
    readonly apiKey: string;
    readonly clientSecret: string;
}): Promise<{
    readonly bodySha256: string;
    readonly authentication: 'hmac-sha256';
    readonly freshness: 'not-provided';
    readonly authoritative: false;
    readonly notifications: readonly RideWithGpsWebhookHint[];
}>;
