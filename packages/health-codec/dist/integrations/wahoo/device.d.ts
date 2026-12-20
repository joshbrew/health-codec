import type { createWahooDataClient } from './cloud/wahoo.js';
/** Wahoo own-account workouts; native file hooks and plan/power-zone methods remain on specific. */
export declare function wahooDevice(client: ReturnType<typeof createWahooDataClient>): Readonly<{
    id: string;
    transport: 'cloud';
    api: import("../../cloud/types.js").CloudTypedClient<Readonly<{
        user(): Promise<{
            [key: string]: import("../../cloud/types.js").Json;
        }>;
        workouts(input?: {
            readonly page?: number;
            readonly perPage?: number;
        }): Promise<{
            [key: string]: import("../../cloud/types.js").Json;
        }>;
        workout(value: string | number): Promise<{
            [key: string]: import("../../cloud/types.js").Json;
        }>;
        workoutSummary(value: string | number): Promise<{
            [key: string]: import("../../cloud/types.js").Json;
        } | null>;
        plans: (externalId?: string) => Promise<{
            [key: string]: import("../../cloud/types.js").Json;
        }[]>;
        plan(value: string | number): Promise<{
            [key: string]: import("../../cloud/types.js").Json;
        }>;
        plansForWorkout: (value: string | number) => Promise<{
            [key: string]: import("../../cloud/types.js").Json;
        }[]>;
        routes: (externalId?: string) => Promise<{
            [key: string]: import("../../cloud/types.js").Json;
        }[]>;
        route(value: string | number): Promise<{
            [key: string]: import("../../cloud/types.js").Json;
        }>;
        powerZones: () => Promise<{
            [key: string]: import("../../cloud/types.js").Json;
        }[]>;
        powerZone(value: string | number): Promise<{
            [key: string]: import("../../cloud/types.js").Json;
        }>;
    }>, {
        plan: import("./cloud/expected-wahoo.js").WahooWireResponses['plan'];
        plans: import("./cloud/expected-wahoo.js").WahooWireResponses['plans'];
        plansForWorkout: import("./cloud/expected-wahoo.js").WahooWireResponses['plansForWorkout'];
        powerZone: import("./cloud/expected-wahoo.js").WahooWireResponses['powerZone'];
        powerZones: import("./cloud/expected-wahoo.js").WahooWireResponses['powerZones'];
        route: import("./cloud/expected-wahoo.js").WahooWireResponses['route'];
        routes: import("./cloud/expected-wahoo.js").WahooWireResponses['routes'];
        user: import("./cloud/expected-wahoo.js").WahooWireResponses['user'];
        workout: import("./cloud/expected-wahoo.js").WahooWireResponses['workout'];
        workouts: import("./cloud/expected-wahoo.js").WahooWireResponses['workouts'];
        workoutSummary: import("./cloud/expected-wahoo.js").WahooWireResponses['workoutSummary'] | null;
    }>;
    setup: () => {
        readonly status: 'ready';
        readonly session: import("../../cloud/types.js").CloudTypedClient<Readonly<{
            user(): Promise<{
                [key: string]: import("../../cloud/types.js").Json;
            }>;
            workouts(input?: {
                readonly page?: number;
                readonly perPage?: number;
            }): Promise<{
                [key: string]: import("../../cloud/types.js").Json;
            }>;
            workout(value: string | number): Promise<{
                [key: string]: import("../../cloud/types.js").Json;
            }>;
            workoutSummary(value: string | number): Promise<{
                [key: string]: import("../../cloud/types.js").Json;
            } | null>;
            plans: (externalId?: string) => Promise<{
                [key: string]: import("../../cloud/types.js").Json;
            }[]>;
            plan(value: string | number): Promise<{
                [key: string]: import("../../cloud/types.js").Json;
            }>;
            plansForWorkout: (value: string | number) => Promise<{
                [key: string]: import("../../cloud/types.js").Json;
            }[]>;
            routes: (externalId?: string) => Promise<{
                [key: string]: import("../../cloud/types.js").Json;
            }[]>;
            route(value: string | number): Promise<{
                [key: string]: import("../../cloud/types.js").Json;
            }>;
            powerZones: () => Promise<{
                [key: string]: import("../../cloud/types.js").Json;
            }[]>;
            powerZone(value: string | number): Promise<{
                [key: string]: import("../../cloud/types.js").Json;
            }>;
        }>, {
            plan: import("./cloud/expected-wahoo.js").WahooWireResponses['plan'];
            plans: import("./cloud/expected-wahoo.js").WahooWireResponses['plans'];
            plansForWorkout: import("./cloud/expected-wahoo.js").WahooWireResponses['plansForWorkout'];
            powerZone: import("./cloud/expected-wahoo.js").WahooWireResponses['powerZone'];
            powerZones: import("./cloud/expected-wahoo.js").WahooWireResponses['powerZones'];
            route: import("./cloud/expected-wahoo.js").WahooWireResponses['route'];
            routes: import("./cloud/expected-wahoo.js").WahooWireResponses['routes'];
            user: import("./cloud/expected-wahoo.js").WahooWireResponses['user'];
            workout: import("./cloud/expected-wahoo.js").WahooWireResponses['workout'];
            workouts: import("./cloud/expected-wahoo.js").WahooWireResponses['workouts'];
            workoutSummary: import("./cloud/expected-wahoo.js").WahooWireResponses['workoutSummary'] | null;
        }>;
    };
    getActivity: (query?: Parameters<typeof client.workouts>[0]) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/expected-wahoo.js").WahooWireworkouts & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("./cloud/expected-wahoo.js").WahooWireworkouts & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("../../api/types.js").HealthStandardProjection>>;
    getProfile: () => Promise<import("../../api/types.js").HealthPayload<import("./cloud/expected-wahoo.js").WahooWireuser & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("./cloud/expected-wahoo.js").WahooWireuser & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("../../api/types.js").HealthStandardProjection>>;
}>;
