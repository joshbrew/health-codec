export declare const rideWithGpsRoutes: {
    readonly getCurrentUser: {
        readonly path: "/api/v1/users/current.json";
        readonly root: "user";
        readonly kind: "json";
        readonly organization: false;
        readonly parameters: {};
    };
    readonly listCollections: {
        readonly path: "/api/v1/collections.json";
        readonly root: "collections";
        readonly kind: "json";
        readonly organization: false;
        readonly parameters: {
            readonly page: {
                readonly location: "query";
                readonly type: "integer";
                readonly required: false;
                readonly minimum: 1;
            };
            readonly page_size: {
                readonly location: "query";
                readonly type: "integer";
                readonly required: false;
                readonly minimum: 20;
                readonly maximum: 200;
            };
            readonly name: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
            };
            readonly visibility: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
                readonly values: readonly ["public", "followers_only", "mutual_followers_only", "private", "members_only", "managers_only"];
            };
        };
    };
    readonly getCollection: {
        readonly path: "/api/v1/collections/{id}.json";
        readonly root: "collection";
        readonly kind: "json";
        readonly organization: false;
        readonly parameters: {
            readonly id: {
                readonly location: "path";
                readonly type: "integer";
                readonly required: true;
            };
            readonly privacy_code: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
            };
        };
    };
    readonly getPinnedCollection: {
        readonly path: "/api/v1/collections/pinned.json";
        readonly root: "collection";
        readonly kind: "json";
        readonly organization: false;
        readonly parameters: {};
    };
    readonly listEvents: {
        readonly path: "/api/v1/events.json";
        readonly root: "events";
        readonly kind: "json";
        readonly organization: false;
        readonly parameters: {
            readonly page: {
                readonly location: "query";
                readonly type: "integer";
                readonly required: false;
                readonly minimum: 1;
            };
            readonly page_size: {
                readonly location: "query";
                readonly type: "integer";
                readonly required: false;
                readonly minimum: 20;
                readonly maximum: 200;
            };
            readonly name: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
            };
            readonly visibility: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
                readonly values: readonly ["public", "followers_only", "mutual_followers_only", "private", "members_only", "managers_only"];
            };
            readonly archived: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
                readonly values: readonly ["true", "false"];
            };
        };
    };
    readonly getEvent: {
        readonly path: "/api/v1/events/{id}.json";
        readonly root: "event";
        readonly kind: "json";
        readonly organization: false;
        readonly parameters: {
            readonly id: {
                readonly location: "path";
                readonly type: "integer";
                readonly required: true;
            };
            readonly privacy_code: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
            };
        };
    };
    readonly listExperienceGuidePages: {
        readonly path: "/api/v1/experiences/{experience_id}/guide_pages.json";
        readonly root: "guide_pages";
        readonly kind: "json";
        readonly organization: true;
        readonly parameters: {
            readonly experience_id: {
                readonly location: "path";
                readonly type: "integer";
                readonly required: true;
            };
        };
    };
    readonly getExperienceGuidePage: {
        readonly path: "/api/v1/experiences/{experience_id}/guide_pages/{id}.json";
        readonly root: "guide_page";
        readonly kind: "json";
        readonly organization: true;
        readonly parameters: {
            readonly experience_id: {
                readonly location: "path";
                readonly type: "integer";
                readonly required: true;
            };
            readonly id: {
                readonly location: "path";
                readonly type: "integer";
                readonly required: true;
            };
        };
    };
    readonly listExperiencePackages: {
        readonly path: "/api/v1/experiences/{experience_id}/packages.json";
        readonly root: "packages";
        readonly kind: "json";
        readonly organization: true;
        readonly parameters: {
            readonly experience_id: {
                readonly location: "path";
                readonly type: "integer";
                readonly required: true;
            };
            readonly page: {
                readonly location: "query";
                readonly type: "integer";
                readonly required: false;
                readonly minimum: 1;
            };
            readonly page_size: {
                readonly location: "query";
                readonly type: "integer";
                readonly required: false;
                readonly minimum: 20;
                readonly maximum: 200;
            };
        };
    };
    readonly getExperiencePackage: {
        readonly path: "/api/v1/experiences/{experience_id}/packages/{id}.json";
        readonly root: "package";
        readonly kind: "json";
        readonly organization: true;
        readonly parameters: {
            readonly experience_id: {
                readonly location: "path";
                readonly type: "integer";
                readonly required: true;
            };
            readonly id: {
                readonly location: "path";
                readonly type: "integer";
                readonly required: true;
            };
        };
    };
    readonly listExperiences: {
        readonly path: "/api/v1/experiences.json";
        readonly root: "experiences";
        readonly kind: "json";
        readonly organization: true;
        readonly parameters: {
            readonly page: {
                readonly location: "query";
                readonly type: "integer";
                readonly required: false;
                readonly minimum: 1;
            };
            readonly page_size: {
                readonly location: "query";
                readonly type: "integer";
                readonly required: false;
                readonly minimum: 20;
                readonly maximum: 200;
            };
            readonly name: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
            };
            readonly archived: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
                readonly values: readonly ["true", "false"];
            };
        };
    };
    readonly getExperience: {
        readonly path: "/api/v1/experiences/{id}.json";
        readonly root: "experience";
        readonly kind: "json";
        readonly organization: true;
        readonly parameters: {
            readonly id: {
                readonly location: "path";
                readonly type: "integer";
                readonly required: true;
            };
        };
    };
    readonly listPointsOfInterest: {
        readonly path: "/api/v1/points_of_interest.json";
        readonly root: "points_of_interest";
        readonly kind: "json";
        readonly organization: true;
        readonly parameters: {
            readonly page: {
                readonly location: "query";
                readonly type: "integer";
                readonly required: false;
                readonly minimum: 1;
            };
            readonly page_size: {
                readonly location: "query";
                readonly type: "integer";
                readonly required: false;
                readonly minimum: 20;
                readonly maximum: 200;
            };
        };
    };
    readonly getPointOfInterest: {
        readonly path: "/api/v1/points_of_interest/{id}.json";
        readonly root: "point_of_interest";
        readonly kind: "json";
        readonly organization: true;
        readonly parameters: {
            readonly id: {
                readonly location: "path";
                readonly type: "integer";
                readonly required: true;
            };
        };
    };
    readonly listRoutes: {
        readonly path: "/api/v1/routes.json";
        readonly root: "routes";
        readonly kind: "json";
        readonly organization: false;
        readonly parameters: {
            readonly page: {
                readonly location: "query";
                readonly type: "integer";
                readonly required: false;
                readonly minimum: 1;
            };
            readonly page_size: {
                readonly location: "query";
                readonly type: "integer";
                readonly required: false;
                readonly minimum: 20;
                readonly maximum: 200;
            };
            readonly name: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
            };
            readonly visibility: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
                readonly values: readonly ["public", "followers_only", "mutual_followers_only", "private", "members_only", "managers_only"];
            };
            readonly distance_min: {
                readonly location: "query";
                readonly type: "integer";
                readonly required: false;
                readonly minimum: 0;
            };
            readonly distance_max: {
                readonly location: "query";
                readonly type: "integer";
                readonly required: false;
                readonly minimum: 0;
            };
            readonly elevation_gain_min: {
                readonly location: "query";
                readonly type: "integer";
                readonly required: false;
                readonly minimum: 0;
            };
            readonly elevation_gain_max: {
                readonly location: "query";
                readonly type: "integer";
                readonly required: false;
                readonly minimum: 0;
            };
            readonly archived: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
                readonly values: readonly ["true", "false"];
            };
        };
    };
    readonly getRoute: {
        readonly path: "/api/v1/routes/{id}.json";
        readonly root: "route";
        readonly kind: "json";
        readonly organization: false;
        readonly parameters: {
            readonly id: {
                readonly location: "path";
                readonly type: "integer";
                readonly required: true;
            };
            readonly privacy_code: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
            };
        };
    };
    readonly getRoutePolyline: {
        readonly path: "/api/v1/routes/{id}/polyline.json";
        readonly root: "polyline";
        readonly kind: "json";
        readonly organization: false;
        readonly parameters: {
            readonly id: {
                readonly location: "path";
                readonly type: "integer";
                readonly required: true;
            };
            readonly privacy_code: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
            };
        };
    };
    readonly downloadRoute: {
        readonly path: "/api/v1/routes/{id}.{format}";
        readonly root: null;
        readonly kind: "bytes";
        readonly organization: false;
        readonly parameters: {
            readonly id: {
                readonly location: "path";
                readonly type: "integer";
                readonly required: true;
            };
            readonly format: {
                readonly location: "path";
                readonly type: "string";
                readonly required: true;
                readonly values: readonly ["gpx", "tcx", "fit", "kml"];
            };
            readonly privacy_code: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
            };
        };
    };
    readonly getSyncInfo: {
        readonly path: "/api/v1/sync.json";
        readonly root: "items";
        readonly kind: "json";
        readonly organization: false;
        readonly parameters: {
            readonly since: {
                readonly location: "query";
                readonly type: "string";
                readonly required: true;
            };
            readonly assets: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
                readonly values: readonly ["routes", "trips", "routes,trips"];
            };
        };
    };
    readonly getTask: {
        readonly path: "/api/v1/tasks/{id}.json";
        readonly root: "task";
        readonly kind: "json";
        readonly organization: false;
        readonly parameters: {
            readonly id: {
                readonly location: "path";
                readonly type: "integer";
                readonly required: true;
            };
        };
    };
    readonly listTrips: {
        readonly path: "/api/v1/trips.json";
        readonly root: "trips";
        readonly kind: "json";
        readonly organization: false;
        readonly parameters: {
            readonly page: {
                readonly location: "query";
                readonly type: "integer";
                readonly required: false;
                readonly minimum: 1;
            };
            readonly page_size: {
                readonly location: "query";
                readonly type: "integer";
                readonly required: false;
                readonly minimum: 20;
                readonly maximum: 200;
            };
            readonly name: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
            };
            readonly visibility: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
                readonly values: readonly ["public", "followers_only", "mutual_followers_only", "private", "members_only", "managers_only"];
            };
            readonly distance_min: {
                readonly location: "query";
                readonly type: "integer";
                readonly required: false;
                readonly minimum: 0;
            };
            readonly distance_max: {
                readonly location: "query";
                readonly type: "integer";
                readonly required: false;
                readonly minimum: 0;
            };
            readonly elevation_gain_min: {
                readonly location: "query";
                readonly type: "integer";
                readonly required: false;
                readonly minimum: 0;
            };
            readonly elevation_gain_max: {
                readonly location: "query";
                readonly type: "integer";
                readonly required: false;
                readonly minimum: 0;
            };
            readonly stationary: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
                readonly values: readonly ["true", "false"];
            };
        };
    };
    readonly getTrip: {
        readonly path: "/api/v1/trips/{id}.json";
        readonly root: "trip";
        readonly kind: "json";
        readonly organization: false;
        readonly parameters: {
            readonly id: {
                readonly location: "path";
                readonly type: "integer";
                readonly required: true;
            };
            readonly privacy_code: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
            };
        };
    };
    readonly getTripPolyline: {
        readonly path: "/api/v1/trips/{id}/polyline.json";
        readonly root: "polyline";
        readonly kind: "json";
        readonly organization: false;
        readonly parameters: {
            readonly id: {
                readonly location: "path";
                readonly type: "integer";
                readonly required: true;
            };
            readonly privacy_code: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
            };
        };
    };
    readonly downloadTrip: {
        readonly path: "/api/v1/trips/{id}.{format}";
        readonly root: null;
        readonly kind: "bytes";
        readonly organization: false;
        readonly parameters: {
            readonly id: {
                readonly location: "path";
                readonly type: "integer";
                readonly required: true;
            };
            readonly format: {
                readonly location: "path";
                readonly type: "string";
                readonly required: true;
                readonly values: readonly ["gpx", "tcx", "fit", "kml"];
            };
            readonly privacy_code: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
            };
        };
    };
};
export interface RideWithGpsParameters {
    readonly getCurrentUser: {};
    readonly listCollections: {
        readonly "page"?: string | number;
        readonly "page_size"?: string | number;
        readonly "name"?: string;
        readonly "visibility"?: "public" | "followers_only" | "mutual_followers_only" | "private" | "members_only" | "managers_only";
    };
    readonly getCollection: {
        readonly "id": string | number;
        readonly "privacy_code"?: string;
    };
    readonly getPinnedCollection: {};
    readonly listEvents: {
        readonly "page"?: string | number;
        readonly "page_size"?: string | number;
        readonly "name"?: string;
        readonly "visibility"?: "public" | "followers_only" | "mutual_followers_only" | "private" | "members_only" | "managers_only";
        readonly "archived"?: "true" | "false";
    };
    readonly getEvent: {
        readonly "id": string | number;
        readonly "privacy_code"?: string;
    };
    readonly listExperienceGuidePages: {
        readonly "experience_id": string | number;
    };
    readonly getExperienceGuidePage: {
        readonly "experience_id": string | number;
        readonly "id": string | number;
    };
    readonly listExperiencePackages: {
        readonly "experience_id": string | number;
        readonly "page"?: string | number;
        readonly "page_size"?: string | number;
    };
    readonly getExperiencePackage: {
        readonly "experience_id": string | number;
        readonly "id": string | number;
    };
    readonly listExperiences: {
        readonly "page"?: string | number;
        readonly "page_size"?: string | number;
        readonly "name"?: string;
        readonly "archived"?: "true" | "false";
    };
    readonly getExperience: {
        readonly "id": string | number;
    };
    readonly listPointsOfInterest: {
        readonly "page"?: string | number;
        readonly "page_size"?: string | number;
    };
    readonly getPointOfInterest: {
        readonly "id": string | number;
    };
    readonly listRoutes: {
        readonly "page"?: string | number;
        readonly "page_size"?: string | number;
        readonly "name"?: string;
        readonly "visibility"?: "public" | "followers_only" | "mutual_followers_only" | "private" | "members_only" | "managers_only";
        readonly "distance_min"?: string | number;
        readonly "distance_max"?: string | number;
        readonly "elevation_gain_min"?: string | number;
        readonly "elevation_gain_max"?: string | number;
        readonly "archived"?: "true" | "false";
    };
    readonly getRoute: {
        readonly "id": string | number;
        readonly "privacy_code"?: string;
    };
    readonly getRoutePolyline: {
        readonly "id": string | number;
        readonly "privacy_code"?: string;
    };
    readonly downloadRoute: {
        readonly "id": string | number;
        readonly "format": "gpx" | "tcx" | "fit" | "kml";
        readonly "privacy_code"?: string;
    };
    readonly getSyncInfo: {
        readonly "since": string;
        readonly "assets"?: "routes" | "trips" | "routes,trips";
    };
    readonly getTask: {
        readonly "id": string | number;
    };
    readonly listTrips: {
        readonly "page"?: string | number;
        readonly "page_size"?: string | number;
        readonly "name"?: string;
        readonly "visibility"?: "public" | "followers_only" | "mutual_followers_only" | "private" | "members_only" | "managers_only";
        readonly "distance_min"?: string | number;
        readonly "distance_max"?: string | number;
        readonly "elevation_gain_min"?: string | number;
        readonly "elevation_gain_max"?: string | number;
        readonly "stationary"?: "true" | "false";
    };
    readonly getTrip: {
        readonly "id": string | number;
        readonly "privacy_code"?: string;
    };
    readonly getTripPolyline: {
        readonly "id": string | number;
        readonly "privacy_code"?: string;
    };
    readonly downloadTrip: {
        readonly "id": string | number;
        readonly "format": "gpx" | "tcx" | "fit" | "kml";
        readonly "privacy_code"?: string;
    };
}
export type RideWithGpsOperation = keyof RideWithGpsParameters;
