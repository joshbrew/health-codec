import type { createRideWithGpsDataClient } from './cloud/ridewithgps.js';
/** Activate a configured Ride with GPS client. Trip pages remain activities, calendar events remain events;
 * route plans, polylines, collections and other native operations remain available on handle.api.
 * This neither grants asset access nor broadens the supplied client's account/organization policy.
 */
export declare function rideWithGpsDevice(client: ReturnType<typeof createRideWithGpsDataClient>): Readonly<{
    id: string;
    transport: 'cloud';
    api: Readonly<{
        read: <K extends import("./cloud/ridewithgps-routes.js").RideWithGpsOperation>(operation: K, input: import("./cloud/ridewithgps-routes.js").RideWithGpsParameters[K]) => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/expected-ridewithgps.js").RideWithGpsWireResponses[K] & import("../../cloud/types.js").Json>>;
        user: () => Promise<{
            readonly [field: string]: unknown;
            readonly user: import("./cloud/expected-ridewithgps.js").RideWithGpsWireUserSummary;
        } & import("../../cloud/types.js").Json>;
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
        } & import("../../cloud/types.js").Json>;
        routes: Readonly<{
            list: (input?: import("./cloud/ridewithgps-routes.js").RideWithGpsParameters['listRoutes']) => Promise<{
                readonly [field: string]: unknown;
                readonly routes: readonly (import("./cloud/expected-ridewithgps.js").RideWithGpsWireRouteSummary)[];
                readonly meta: {
                    readonly [field: string]: unknown;
                    readonly "pagination": import("./cloud/expected-ridewithgps.js").RideWithGpsWirePaginationMeta;
                };
            } & import("../../cloud/types.js").Json>;
            get: (value: string | number) => Promise<{
                readonly [field: string]: unknown;
                readonly route: import("./cloud/expected-ridewithgps.js").RideWithGpsWireRoute;
            } & import("../../cloud/types.js").Json>;
            polyline: (value: string | number) => Promise<{
                readonly [field: string]: unknown;
                readonly polyline: import("./cloud/expected-ridewithgps.js").RideWithGpsWirePolyline;
            } & import("../../cloud/types.js").Json>;
        }>;
        trips: Readonly<{
            list: (input?: import("./cloud/ridewithgps-routes.js").RideWithGpsParameters['listTrips']) => Promise<{
                readonly [field: string]: unknown;
                readonly trips: readonly (import("./cloud/expected-ridewithgps.js").RideWithGpsWireTripSummary)[];
                readonly meta: {
                    readonly [field: string]: unknown;
                    readonly "pagination": import("./cloud/expected-ridewithgps.js").RideWithGpsWirePaginationMeta;
                };
            } & import("../../cloud/types.js").Json>;
            get: (value: string | number) => Promise<{
                readonly [field: string]: unknown;
                readonly trip: import("./cloud/expected-ridewithgps.js").RideWithGpsWireTrip;
            } & import("../../cloud/types.js").Json>;
            polyline: (value: string | number) => Promise<{
                readonly [field: string]: unknown;
                readonly polyline: import("./cloud/expected-ridewithgps.js").RideWithGpsWirePolyline;
            } & import("../../cloud/types.js").Json>;
        }>;
        collections: Readonly<{
            list: (input?: import("./cloud/ridewithgps-routes.js").RideWithGpsParameters['listCollections']) => Promise<{
                readonly [field: string]: unknown;
                readonly collections: readonly (import("./cloud/expected-ridewithgps.js").RideWithGpsWireCollectionSummary)[];
            } & import("../../cloud/types.js").Json>;
            get: (value: string | number) => Promise<{
                readonly [field: string]: unknown;
                readonly collection: import("./cloud/expected-ridewithgps.js").RideWithGpsWireCollection;
            } & import("../../cloud/types.js").Json>;
            pinned: () => Promise<{
                readonly [field: string]: unknown;
                readonly collection: import("./cloud/expected-ridewithgps.js").RideWithGpsWireCollection;
            } & import("../../cloud/types.js").Json>;
        }>;
        events: Readonly<{
            list: (input?: import("./cloud/ridewithgps-routes.js").RideWithGpsParameters['listEvents']) => Promise<{
                readonly [field: string]: unknown;
                readonly events?: readonly (import("./cloud/expected-ridewithgps.js").RideWithGpsWireEventSummary)[];
                readonly meta?: {
                    readonly [field: string]: unknown;
                    readonly "pagination": import("./cloud/expected-ridewithgps.js").RideWithGpsWirePaginationMeta;
                };
            } & import("../../cloud/types.js").Json>;
            get: (value: string | number) => Promise<{
                readonly [field: string]: unknown;
                readonly event?: import("./cloud/expected-ridewithgps.js").RideWithGpsWireEvent;
            } & import("../../cloud/types.js").Json>;
        }>;
        experiences: Readonly<{
            list: (input?: import("./cloud/ridewithgps-routes.js").RideWithGpsParameters['listExperiences']) => Promise<{
                readonly [field: string]: unknown;
                readonly experiences: readonly (import("./cloud/expected-ridewithgps.js").RideWithGpsWireExperienceSummary)[];
                readonly meta: {
                    readonly [field: string]: unknown;
                    readonly "pagination": import("./cloud/expected-ridewithgps.js").RideWithGpsWirePaginationMeta;
                };
            } & import("../../cloud/types.js").Json>;
            get: (value: string | number) => Promise<{
                readonly [field: string]: unknown;
                readonly experience: import("./cloud/expected-ridewithgps.js").RideWithGpsWireExperience;
            } & import("../../cloud/types.js").Json>;
            guidePages: (experienceId: string | number) => Promise<{
                readonly [field: string]: unknown;
                readonly guide_pages: readonly (import("./cloud/expected-ridewithgps.js").RideWithGpsWireExperienceGuidePage)[];
            } & import("../../cloud/types.js").Json>;
            packages: (experienceId: string | number, input?: Omit<import("./cloud/ridewithgps-routes.js").RideWithGpsParameters['listExperiencePackages'], 'experience_id'>) => Promise<{
                readonly [field: string]: unknown;
                readonly packages: readonly (import("./cloud/expected-ridewithgps.js").RideWithGpsWireExperiencePackage)[];
                readonly meta: {
                    readonly [field: string]: unknown;
                    readonly "pagination": import("./cloud/expected-ridewithgps.js").RideWithGpsWirePaginationMeta;
                };
            } & import("../../cloud/types.js").Json>;
        }>;
        pointsOfInterest: Readonly<{
            list: (input?: import("./cloud/ridewithgps-routes.js").RideWithGpsParameters['listPointsOfInterest']) => Promise<{
                readonly [field: string]: unknown;
                readonly points_of_interest?: readonly (import("./cloud/expected-ridewithgps.js").RideWithGpsWirePointOfInterestSummary)[];
                readonly meta?: {
                    readonly [field: string]: unknown;
                    readonly "pagination": import("./cloud/expected-ridewithgps.js").RideWithGpsWirePaginationMeta;
                };
            } & import("../../cloud/types.js").Json>;
            get: (value: string | number) => Promise<{
                readonly [field: string]: unknown;
                readonly point_of_interest?: import("./cloud/expected-ridewithgps.js").RideWithGpsWirePointOfInterest;
            } & import("../../cloud/types.js").Json>;
        }>;
        task: (value: string | number) => Promise<{
            readonly [field: string]: unknown;
            readonly task: import("./cloud/expected-ridewithgps.js").RideWithGpsWireTask;
        } & import("../../cloud/types.js").Json>;
    }>;
    setup: () => {
        readonly status: 'ready';
        readonly session: Readonly<{
            read: <K extends import("./cloud/ridewithgps-routes.js").RideWithGpsOperation>(operation: K, input: import("./cloud/ridewithgps-routes.js").RideWithGpsParameters[K]) => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/expected-ridewithgps.js").RideWithGpsWireResponses[K] & import("../../cloud/types.js").Json>>;
            user: () => Promise<{
                readonly [field: string]: unknown;
                readonly user: import("./cloud/expected-ridewithgps.js").RideWithGpsWireUserSummary;
            } & import("../../cloud/types.js").Json>;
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
            } & import("../../cloud/types.js").Json>;
            routes: Readonly<{
                list: (input?: import("./cloud/ridewithgps-routes.js").RideWithGpsParameters['listRoutes']) => Promise<{
                    readonly [field: string]: unknown;
                    readonly routes: readonly (import("./cloud/expected-ridewithgps.js").RideWithGpsWireRouteSummary)[];
                    readonly meta: {
                        readonly [field: string]: unknown;
                        readonly "pagination": import("./cloud/expected-ridewithgps.js").RideWithGpsWirePaginationMeta;
                    };
                } & import("../../cloud/types.js").Json>;
                get: (value: string | number) => Promise<{
                    readonly [field: string]: unknown;
                    readonly route: import("./cloud/expected-ridewithgps.js").RideWithGpsWireRoute;
                } & import("../../cloud/types.js").Json>;
                polyline: (value: string | number) => Promise<{
                    readonly [field: string]: unknown;
                    readonly polyline: import("./cloud/expected-ridewithgps.js").RideWithGpsWirePolyline;
                } & import("../../cloud/types.js").Json>;
            }>;
            trips: Readonly<{
                list: (input?: import("./cloud/ridewithgps-routes.js").RideWithGpsParameters['listTrips']) => Promise<{
                    readonly [field: string]: unknown;
                    readonly trips: readonly (import("./cloud/expected-ridewithgps.js").RideWithGpsWireTripSummary)[];
                    readonly meta: {
                        readonly [field: string]: unknown;
                        readonly "pagination": import("./cloud/expected-ridewithgps.js").RideWithGpsWirePaginationMeta;
                    };
                } & import("../../cloud/types.js").Json>;
                get: (value: string | number) => Promise<{
                    readonly [field: string]: unknown;
                    readonly trip: import("./cloud/expected-ridewithgps.js").RideWithGpsWireTrip;
                } & import("../../cloud/types.js").Json>;
                polyline: (value: string | number) => Promise<{
                    readonly [field: string]: unknown;
                    readonly polyline: import("./cloud/expected-ridewithgps.js").RideWithGpsWirePolyline;
                } & import("../../cloud/types.js").Json>;
            }>;
            collections: Readonly<{
                list: (input?: import("./cloud/ridewithgps-routes.js").RideWithGpsParameters['listCollections']) => Promise<{
                    readonly [field: string]: unknown;
                    readonly collections: readonly (import("./cloud/expected-ridewithgps.js").RideWithGpsWireCollectionSummary)[];
                } & import("../../cloud/types.js").Json>;
                get: (value: string | number) => Promise<{
                    readonly [field: string]: unknown;
                    readonly collection: import("./cloud/expected-ridewithgps.js").RideWithGpsWireCollection;
                } & import("../../cloud/types.js").Json>;
                pinned: () => Promise<{
                    readonly [field: string]: unknown;
                    readonly collection: import("./cloud/expected-ridewithgps.js").RideWithGpsWireCollection;
                } & import("../../cloud/types.js").Json>;
            }>;
            events: Readonly<{
                list: (input?: import("./cloud/ridewithgps-routes.js").RideWithGpsParameters['listEvents']) => Promise<{
                    readonly [field: string]: unknown;
                    readonly events?: readonly (import("./cloud/expected-ridewithgps.js").RideWithGpsWireEventSummary)[];
                    readonly meta?: {
                        readonly [field: string]: unknown;
                        readonly "pagination": import("./cloud/expected-ridewithgps.js").RideWithGpsWirePaginationMeta;
                    };
                } & import("../../cloud/types.js").Json>;
                get: (value: string | number) => Promise<{
                    readonly [field: string]: unknown;
                    readonly event?: import("./cloud/expected-ridewithgps.js").RideWithGpsWireEvent;
                } & import("../../cloud/types.js").Json>;
            }>;
            experiences: Readonly<{
                list: (input?: import("./cloud/ridewithgps-routes.js").RideWithGpsParameters['listExperiences']) => Promise<{
                    readonly [field: string]: unknown;
                    readonly experiences: readonly (import("./cloud/expected-ridewithgps.js").RideWithGpsWireExperienceSummary)[];
                    readonly meta: {
                        readonly [field: string]: unknown;
                        readonly "pagination": import("./cloud/expected-ridewithgps.js").RideWithGpsWirePaginationMeta;
                    };
                } & import("../../cloud/types.js").Json>;
                get: (value: string | number) => Promise<{
                    readonly [field: string]: unknown;
                    readonly experience: import("./cloud/expected-ridewithgps.js").RideWithGpsWireExperience;
                } & import("../../cloud/types.js").Json>;
                guidePages: (experienceId: string | number) => Promise<{
                    readonly [field: string]: unknown;
                    readonly guide_pages: readonly (import("./cloud/expected-ridewithgps.js").RideWithGpsWireExperienceGuidePage)[];
                } & import("../../cloud/types.js").Json>;
                packages: (experienceId: string | number, input?: Omit<import("./cloud/ridewithgps-routes.js").RideWithGpsParameters['listExperiencePackages'], 'experience_id'>) => Promise<{
                    readonly [field: string]: unknown;
                    readonly packages: readonly (import("./cloud/expected-ridewithgps.js").RideWithGpsWireExperiencePackage)[];
                    readonly meta: {
                        readonly [field: string]: unknown;
                        readonly "pagination": import("./cloud/expected-ridewithgps.js").RideWithGpsWirePaginationMeta;
                    };
                } & import("../../cloud/types.js").Json>;
            }>;
            pointsOfInterest: Readonly<{
                list: (input?: import("./cloud/ridewithgps-routes.js").RideWithGpsParameters['listPointsOfInterest']) => Promise<{
                    readonly [field: string]: unknown;
                    readonly points_of_interest?: readonly (import("./cloud/expected-ridewithgps.js").RideWithGpsWirePointOfInterestSummary)[];
                    readonly meta?: {
                        readonly [field: string]: unknown;
                        readonly "pagination": import("./cloud/expected-ridewithgps.js").RideWithGpsWirePaginationMeta;
                    };
                } & import("../../cloud/types.js").Json>;
                get: (value: string | number) => Promise<{
                    readonly [field: string]: unknown;
                    readonly point_of_interest?: import("./cloud/expected-ridewithgps.js").RideWithGpsWirePointOfInterest;
                } & import("../../cloud/types.js").Json>;
            }>;
            task: (value: string | number) => Promise<{
                readonly [field: string]: unknown;
                readonly task: import("./cloud/expected-ridewithgps.js").RideWithGpsWireTask;
            } & import("../../cloud/types.js").Json>;
        }>;
    };
    getActivity: (query?: Parameters<typeof client.trips.list>[0]) => Promise<import("../../api/types.js").HealthPayload<{
        readonly [field: string]: unknown;
        readonly trips: readonly (import("./cloud/expected-ridewithgps.js").RideWithGpsWireTripSummary)[];
        readonly meta: {
            readonly [field: string]: unknown;
            readonly "pagination": import("./cloud/expected-ridewithgps.js").RideWithGpsWirePaginationMeta;
        };
    } & import("../../cloud/types.js").Json, {
        readonly [field: string]: unknown;
        readonly trips: readonly (import("./cloud/expected-ridewithgps.js").RideWithGpsWireTripSummary)[];
        readonly meta: {
            readonly [field: string]: unknown;
            readonly "pagination": import("./cloud/expected-ridewithgps.js").RideWithGpsWirePaginationMeta;
        };
    } & import("../../cloud/types.js").Json, import("../../api/types.js").HealthStandardProjection>>;
    getEvents: (query?: Parameters<typeof client.events.list>[0]) => Promise<import("../../api/types.js").HealthPayload<{
        readonly [field: string]: unknown;
        readonly events?: readonly (import("./cloud/expected-ridewithgps.js").RideWithGpsWireEventSummary)[];
        readonly meta?: {
            readonly [field: string]: unknown;
            readonly "pagination": import("./cloud/expected-ridewithgps.js").RideWithGpsWirePaginationMeta;
        };
    } & import("../../cloud/types.js").Json, {
        readonly [field: string]: unknown;
        readonly events?: readonly (import("./cloud/expected-ridewithgps.js").RideWithGpsWireEventSummary)[];
        readonly meta?: {
            readonly [field: string]: unknown;
            readonly "pagination": import("./cloud/expected-ridewithgps.js").RideWithGpsWirePaginationMeta;
        };
    } & import("../../cloud/types.js").Json, import("../../api/types.js").HealthStandardProjection>>;
    getProfile: () => Promise<import("../../api/types.js").HealthPayload<{
        readonly [field: string]: unknown;
        readonly user: import("./cloud/expected-ridewithgps.js").RideWithGpsWireUserSummary;
    } & import("../../cloud/types.js").Json, {
        readonly [field: string]: unknown;
        readonly user: import("./cloud/expected-ridewithgps.js").RideWithGpsWireUserSummary;
    } & import("../../cloud/types.js").Json, import("../../api/types.js").HealthStandardProjection>>;
}>;
