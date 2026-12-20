import type { createSuuntoDataClient, SuuntoWorkoutQuery } from './cloud/suunto.js';
/** Suunto bounded 24/7 samples; from/to are UTC query milliseconds. Native timestamp/entryData fields remain authoritative. */
export declare function suuntoDevice(client: ReturnType<typeof createSuuntoDataClient>): Readonly<{
    id: string;
    transport: 'cloud';
    api: import("../../cloud/types.js").CloudTypedClient<Readonly<{
        workouts: Readonly<{
            list: (input?: SuuntoWorkoutQuery) => Promise<import("../../cloud/types.js").Json>;
            get: (key: string, select?: readonly import("./cloud/suunto-extensions.js").SuuntoWorkoutExtension[]) => Promise<import("../../cloud/types.js").Json>;
        }>;
        samples: Readonly<{
            activity: (fromMs: number, toMs: number) => Promise<import("../../cloud/types.js").Json[]>;
            sleep: (fromMs: number, toMs: number) => Promise<import("../../cloud/types.js").Json[]>;
            recovery: (fromMs: number, toMs: number) => Promise<import("../../cloud/types.js").Json[]>;
            dailyStatistics: (from: string, to: string) => Promise<import("../../cloud/types.js").Json[]>;
        }>;
        routes: Readonly<{
            list(input?: {
                readonly page?: number;
                readonly size?: number;
                readonly since?: number;
                readonly sort?: 'asc' | 'desc';
            }): Promise<import("../../cloud/types.js").Json[]>;
            get(value: string): Promise<{
                [key: string]: import("../../cloud/types.js").Json;
            }>;
        }>;
        pointsOfInterest: Readonly<{
            list(input?: {
                readonly limit?: number;
                readonly offset?: number;
            }): Promise<import("../../cloud/types.js").Json[]>;
            get(value: string): Promise<import("../../cloud/types.js").Json>;
        }>;
        guides: Readonly<{
            list(input?: {
                readonly limit?: number;
                readonly offset?: number;
                readonly fileSince?: number;
            }): Promise<import("../../cloud/types.js").Json>;
        }>;
        uploadStatus(value: string): Promise<import("../../cloud/types.js").Json>;
        legacy: Readonly<{
            workouts: (input?: SuuntoWorkoutQuery) => Promise<import("../../cloud/types.js").Json>;
            workout: (key: string) => Promise<import("../../cloud/types.js").Json>;
            summary: (key: string) => Promise<import("../../cloud/types.js").Json>;
            dailyStatistics: (from: string, to: string) => Promise<import("../../cloud/types.js").Json[]>;
        }>;
    }>, import("./cloud/suunto.js").SuuntoReadOutputs>;
    setup: () => {
        readonly status: 'ready';
        readonly session: import("../../cloud/types.js").CloudTypedClient<Readonly<{
            workouts: Readonly<{
                list: (input?: SuuntoWorkoutQuery) => Promise<import("../../cloud/types.js").Json>;
                get: (key: string, select?: readonly import("./cloud/suunto-extensions.js").SuuntoWorkoutExtension[]) => Promise<import("../../cloud/types.js").Json>;
            }>;
            samples: Readonly<{
                activity: (fromMs: number, toMs: number) => Promise<import("../../cloud/types.js").Json[]>;
                sleep: (fromMs: number, toMs: number) => Promise<import("../../cloud/types.js").Json[]>;
                recovery: (fromMs: number, toMs: number) => Promise<import("../../cloud/types.js").Json[]>;
                dailyStatistics: (from: string, to: string) => Promise<import("../../cloud/types.js").Json[]>;
            }>;
            routes: Readonly<{
                list(input?: {
                    readonly page?: number;
                    readonly size?: number;
                    readonly since?: number;
                    readonly sort?: 'asc' | 'desc';
                }): Promise<import("../../cloud/types.js").Json[]>;
                get(value: string): Promise<{
                    [key: string]: import("../../cloud/types.js").Json;
                }>;
            }>;
            pointsOfInterest: Readonly<{
                list(input?: {
                    readonly limit?: number;
                    readonly offset?: number;
                }): Promise<import("../../cloud/types.js").Json[]>;
                get(value: string): Promise<import("../../cloud/types.js").Json>;
            }>;
            guides: Readonly<{
                list(input?: {
                    readonly limit?: number;
                    readonly offset?: number;
                    readonly fileSince?: number;
                }): Promise<import("../../cloud/types.js").Json>;
            }>;
            uploadStatus(value: string): Promise<import("../../cloud/types.js").Json>;
            legacy: Readonly<{
                workouts: (input?: SuuntoWorkoutQuery) => Promise<import("../../cloud/types.js").Json>;
                workout: (key: string) => Promise<import("../../cloud/types.js").Json>;
                summary: (key: string) => Promise<import("../../cloud/types.js").Json>;
                dailyStatistics: (from: string, to: string) => Promise<import("../../cloud/types.js").Json[]>;
            }>;
        }>, import("./cloud/suunto.js").SuuntoReadOutputs>;
    };
    getSleep: (query: {
        readonly fromMs: number;
        readonly toMs: number;
    }) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/expected-suunto.js").SuuntoWirenew_247_api__SleepEntryArray & import("../../cloud/types.js").Json[], import("./cloud/expected-suunto.js").SuuntoWirenew_247_api__SleepEntryArray & import("../../cloud/types.js").Json[], import("../../api/types.js").HealthStandardProjection>>;
    getHeartRate: (query: {
        readonly fromMs: number;
        readonly toMs: number;
    }) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/expected-suunto.js").SuuntoWirenew_247_api__DailyActivityEntryDataArray & import("../../cloud/types.js").Json[], import("./cloud/expected-suunto.js").SuuntoWirenew_247_api__DailyActivityEntryDataArray & import("../../cloud/types.js").Json[], import("../../api/types.js").HealthStandardProjection>>;
    getActivity: (query?: SuuntoWorkoutQuery) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/expected-suunto.js").SuuntoWiresuunto_workout_api__STTResponse_LimitedWorkouts_ & import("../../cloud/types.js").Json, import("./cloud/expected-suunto.js").SuuntoWiresuunto_workout_api__STTResponse_LimitedWorkouts_ & import("../../cloud/types.js").Json, import("../../api/types.js").HealthStandardProjection>>;
}>;
