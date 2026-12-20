import type { WhoopQuery, createWhoopDataClient } from './cloud/whoop.js';
/** WHOOP native collections. HR/HRV getters return recovery summaries (including native HRV/resting HR), not live waveform samples. */
export declare function whoopDevice(client: ReturnType<typeof createWhoopDataClient>): Readonly<{
    id: string;
    transport: 'cloud';
    api: Readonly<{
        list<K extends "cycles" | "recoveries" | "sleep" | "workouts">(metric: K, input?: WhoopQuery): Promise<import("./cloud/expected-whoop.js").WhoopWireResponses[{
            cycles: 'getCycleCollection';
            recoveries: 'getRecoveryCollection';
            sleep: 'getSleepCollection';
            workouts: 'getWorkoutCollection';
        }[K]] & {
            [key: string]: import("../../cloud/types.js").Json;
        }>;
        cycle: (id: string | number) => Promise<import("./cloud/expected-whoop.js").WhoopWireCycle & {
            [key: string]: import("../../cloud/types.js").Json;
        }>;
        sleep: (id: string) => Promise<import("./cloud/expected-whoop.js").WhoopWireSleep & {
            [key: string]: import("../../cloud/types.js").Json;
        }>;
        workout: (id: string) => Promise<import("./cloud/expected-whoop.js").WhoopWireWorkoutV2 & {
            [key: string]: import("../../cloud/types.js").Json;
        }>;
        sleepForCycle: (id: string | number) => Promise<import("./cloud/expected-whoop.js").WhoopWireSleep & {
            [key: string]: import("../../cloud/types.js").Json;
        }>;
        recoveryForCycle: (id: string | number) => Promise<import("./cloud/expected-whoop.js").WhoopWireRecovery & {
            [key: string]: import("../../cloud/types.js").Json;
        }>;
        profile: () => Promise<import("./cloud/expected-whoop.js").WhoopWireUserBasicProfile & {
            [key: string]: import("../../cloud/types.js").Json;
        }>;
        bodyMeasurements: () => Promise<import("./cloud/expected-whoop.js").WhoopWireUserBodyMeasurement & {
            [key: string]: import("../../cloud/types.js").Json;
        }>;
        mapActivity: (v1Id: string | number) => Promise<import("./cloud/expected-whoop.js").WhoopWireActivityIdMappingResponse & {
            [key: string]: import("../../cloud/types.js").Json;
        }>;
    }>;
    setup: () => {
        readonly status: 'ready';
        readonly session: Readonly<{
            list<K extends "cycles" | "recoveries" | "sleep" | "workouts">(metric: K, input?: WhoopQuery): Promise<import("./cloud/expected-whoop.js").WhoopWireResponses[{
                cycles: 'getCycleCollection';
                recoveries: 'getRecoveryCollection';
                sleep: 'getSleepCollection';
                workouts: 'getWorkoutCollection';
            }[K]] & {
                [key: string]: import("../../cloud/types.js").Json;
            }>;
            cycle: (id: string | number) => Promise<import("./cloud/expected-whoop.js").WhoopWireCycle & {
                [key: string]: import("../../cloud/types.js").Json;
            }>;
            sleep: (id: string) => Promise<import("./cloud/expected-whoop.js").WhoopWireSleep & {
                [key: string]: import("../../cloud/types.js").Json;
            }>;
            workout: (id: string) => Promise<import("./cloud/expected-whoop.js").WhoopWireWorkoutV2 & {
                [key: string]: import("../../cloud/types.js").Json;
            }>;
            sleepForCycle: (id: string | number) => Promise<import("./cloud/expected-whoop.js").WhoopWireSleep & {
                [key: string]: import("../../cloud/types.js").Json;
            }>;
            recoveryForCycle: (id: string | number) => Promise<import("./cloud/expected-whoop.js").WhoopWireRecovery & {
                [key: string]: import("../../cloud/types.js").Json;
            }>;
            profile: () => Promise<import("./cloud/expected-whoop.js").WhoopWireUserBasicProfile & {
                [key: string]: import("../../cloud/types.js").Json;
            }>;
            bodyMeasurements: () => Promise<import("./cloud/expected-whoop.js").WhoopWireUserBodyMeasurement & {
                [key: string]: import("../../cloud/types.js").Json;
            }>;
            mapActivity: (v1Id: string | number) => Promise<import("./cloud/expected-whoop.js").WhoopWireActivityIdMappingResponse & {
                [key: string]: import("../../cloud/types.js").Json;
            }>;
        }>;
    };
    getSleep: (query?: WhoopQuery) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/expected-whoop.js").WhoopWirePaginatedSleepResponse & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("./cloud/expected-whoop.js").WhoopWirePaginatedSleepResponse & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("../../api/types.js").HealthStandardProjection>>;
    getActivity: (query?: WhoopQuery) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/expected-whoop.js").WhoopWireWorkoutCollection & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("./cloud/expected-whoop.js").WhoopWireWorkoutCollection & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("../../api/types.js").HealthStandardProjection>>;
    getHeartRate: (query?: WhoopQuery) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/expected-whoop.js").WhoopWireRecoveryCollection & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("./cloud/expected-whoop.js").WhoopWireRecoveryCollection & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("../../api/types.js").HealthStandardProjection>>;
    getHrv: (query?: WhoopQuery) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/expected-whoop.js").WhoopWireRecoveryCollection & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("./cloud/expected-whoop.js").WhoopWireRecoveryCollection & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("../../api/types.js").HealthStandardProjection>>;
    getProfile: () => Promise<import("../../api/types.js").HealthPayload<import("./cloud/expected-whoop.js").WhoopWireUserBasicProfile & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("./cloud/expected-whoop.js").WhoopWireUserBasicProfile & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("../../api/types.js").HealthStandardProjection>>;
    getWeight: () => Promise<import("../../api/types.js").HealthPayload<import("./cloud/expected-whoop.js").WhoopWireUserBodyMeasurement & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("./cloud/expected-whoop.js").WhoopWireUserBodyMeasurement & {
        [key: string]: import("../../cloud/types.js").Json;
    }, import("../../api/types.js").HealthStandardProjection>>;
}>;
