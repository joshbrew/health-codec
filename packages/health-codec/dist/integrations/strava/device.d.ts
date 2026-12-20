import type { createStravaClient, StravaActivitiesOptions } from './cloud/strava.js';
/** Strava transient own-athlete reads retain its existing no-persistence and ownership boundaries. */
export declare function stravaDevice(client: ReturnType<typeof createStravaClient>): Readonly<{
    id: string;
    transport: 'cloud';
    api: import("../../cloud/types.js").CloudTypedClient<Readonly<{
        athlete(): Promise<{
            [key: string]: import("../../cloud/types.js").Json;
        }>;
        stats(): Promise<{
            [key: string]: import("../../cloud/types.js").Json;
        }>;
        zones(): Promise<{
            [key: string]: import("../../cloud/types.js").Json;
        }>;
        activities(input?: StravaActivitiesOptions): Promise<import("../../cloud/types.js").Json[]>;
        activity(activityId: string, includeAllEfforts?: boolean): Promise<{
            [key: string]: import("../../cloud/types.js").Json;
        }>;
        laps(activityId: string): Promise<import("../../cloud/types.js").Json[]>;
        activityZones(activityId: string): Promise<import("../../cloud/types.js").Json[]>;
        activityStreams(activityId: string, keys: readonly import("./cloud/strava.js").StravaStreamKey[]): Promise<import("../../cloud/types.js").Json>;
        starredSegments(input?: import("./cloud/strava.js").StravaPageOptions): Promise<import("../../cloud/types.js").Json[]>;
        segment(segmentId: string): Promise<{
            [key: string]: import("../../cloud/types.js").Json;
        }>;
        segmentStreams(segmentId: string, keys: readonly import("./cloud/strava.js").StravaStreamKey[]): Promise<import("../../cloud/types.js").Json>;
        segmentEfforts(input: import("./cloud/strava.js").StravaEffortsOptions): Promise<import("../../cloud/types.js").Json[]>;
        segmentEffort: (value: string) => Promise<{
            [key: string]: import("../../cloud/types.js").Json;
        }>;
        segmentEffortStreams(effortId: string, keys: readonly import("./cloud/strava.js").StravaStreamKey[]): Promise<import("../../cloud/types.js").Json>;
        gear(gearId: string): Promise<{
            [key: string]: import("../../cloud/types.js").Json;
        }>;
        routes(input?: import("./cloud/strava.js").StravaPageOptions): Promise<import("../../cloud/types.js").Json[]>;
        route: (value: string) => Promise<{
            [key: string]: import("../../cloud/types.js").Json;
        }>;
        routeStreams(routeId: string): Promise<import("../../cloud/types.js").Json>;
        routeGPX(routeId: string): Promise<string>;
        routeTCX(routeId: string): Promise<string>;
        close(): void;
    }>, import("./cloud/strava.js").StravaReadOutputs>;
    setup: () => {
        readonly status: 'ready';
        readonly session: import("../../cloud/types.js").CloudTypedClient<Readonly<{
            athlete(): Promise<{
                [key: string]: import("../../cloud/types.js").Json;
            }>;
            stats(): Promise<{
                [key: string]: import("../../cloud/types.js").Json;
            }>;
            zones(): Promise<{
                [key: string]: import("../../cloud/types.js").Json;
            }>;
            activities(input?: StravaActivitiesOptions): Promise<import("../../cloud/types.js").Json[]>;
            activity(activityId: string, includeAllEfforts?: boolean): Promise<{
                [key: string]: import("../../cloud/types.js").Json;
            }>;
            laps(activityId: string): Promise<import("../../cloud/types.js").Json[]>;
            activityZones(activityId: string): Promise<import("../../cloud/types.js").Json[]>;
            activityStreams(activityId: string, keys: readonly import("./cloud/strava.js").StravaStreamKey[]): Promise<import("../../cloud/types.js").Json>;
            starredSegments(input?: import("./cloud/strava.js").StravaPageOptions): Promise<import("../../cloud/types.js").Json[]>;
            segment(segmentId: string): Promise<{
                [key: string]: import("../../cloud/types.js").Json;
            }>;
            segmentStreams(segmentId: string, keys: readonly import("./cloud/strava.js").StravaStreamKey[]): Promise<import("../../cloud/types.js").Json>;
            segmentEfforts(input: import("./cloud/strava.js").StravaEffortsOptions): Promise<import("../../cloud/types.js").Json[]>;
            segmentEffort: (value: string) => Promise<{
                [key: string]: import("../../cloud/types.js").Json;
            }>;
            segmentEffortStreams(effortId: string, keys: readonly import("./cloud/strava.js").StravaStreamKey[]): Promise<import("../../cloud/types.js").Json>;
            gear(gearId: string): Promise<{
                [key: string]: import("../../cloud/types.js").Json;
            }>;
            routes(input?: import("./cloud/strava.js").StravaPageOptions): Promise<import("../../cloud/types.js").Json[]>;
            route: (value: string) => Promise<{
                [key: string]: import("../../cloud/types.js").Json;
            }>;
            routeStreams(routeId: string): Promise<import("../../cloud/types.js").Json>;
            routeGPX(routeId: string): Promise<string>;
            routeTCX(routeId: string): Promise<string>;
            close(): void;
        }>, import("./cloud/strava.js").StravaReadOutputs>;
    };
    getActivity: (query?: StravaActivitiesOptions) => Promise<import("../../api/types.js").HealthPayload<readonly import("./cloud/expected-strava.js").StravaWireSummaryActivity[] & import("../../cloud/types.js").Json[], readonly import("./cloud/expected-strava.js").StravaWireSummaryActivity[] & import("../../cloud/types.js").Json[], import("../../api/types.js").HealthStandardProjection>>;
    getProfile: () => Promise<import("../../api/types.js").HealthPayload<import("./cloud/expected-strava.js").StravaWireMetaAthlete & {
        readonly [field: string]: unknown;
        readonly resource_state?: number | `${bigint}`;
        readonly firstname?: string;
        readonly lastname?: string;
        readonly profile_medium?: string;
        readonly profile?: string;
        readonly city?: string;
        readonly state?: string;
        readonly country?: string;
        readonly sex?: "M" | "F" | (string & {});
        readonly premium?: boolean;
        readonly summit?: boolean;
        readonly created_at?: string;
        readonly updated_at?: string;
    } & {
        readonly [field: string]: unknown;
        readonly follower_count?: number | `${bigint}`;
        readonly friend_count?: number | `${bigint}`;
        readonly measurement_preference?: "feet" | "meters" | (string & {});
        readonly ftp?: number | `${bigint}`;
        readonly weight?: number;
        readonly clubs?: readonly (import("./cloud/expected-strava.js").StravaWireSummaryClub)[];
        readonly bikes?: readonly (import("./cloud/expected-strava.js").StravaWireSummaryGear)[];
        readonly shoes?: readonly (import("./cloud/expected-strava.js").StravaWireSummaryGear)[];
    } & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("./cloud/expected-strava.js").StravaWireMetaAthlete & {
        readonly [field: string]: unknown;
        readonly resource_state?: number | `${bigint}`;
        readonly firstname?: string;
        readonly lastname?: string;
        readonly profile_medium?: string;
        readonly profile?: string;
        readonly city?: string;
        readonly state?: string;
        readonly country?: string;
        readonly sex?: "M" | "F" | (string & {});
        readonly premium?: boolean;
        readonly summit?: boolean;
        readonly created_at?: string;
        readonly updated_at?: string;
    } & {
        readonly [field: string]: unknown;
        readonly follower_count?: number | `${bigint}`;
        readonly friend_count?: number | `${bigint}`;
        readonly measurement_preference?: "feet" | "meters" | (string & {});
        readonly ftp?: number | `${bigint}`;
        readonly weight?: number;
        readonly clubs?: readonly (import("./cloud/expected-strava.js").StravaWireSummaryClub)[];
        readonly bikes?: readonly (import("./cloud/expected-strava.js").StravaWireSummaryGear)[];
        readonly shoes?: readonly (import("./cloud/expected-strava.js").StravaWireSummaryGear)[];
    } & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("../../api/types.js").HealthStandardProjection>>;
}>;
