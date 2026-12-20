import type { createIntervalsDataClient } from './cloud/intervals.js';
/** Intervals wellness is a source summary containing sleep/HRV/weight metrics; the entire native record remains available for each alias. */
export declare function intervalsDevice(client: ReturnType<typeof createIntervalsDataClient>): Readonly<{
    id: string;
    transport: 'cloud';
    api: Readonly<{
        read: <K extends import("./cloud/intervals-routes.js").IntervalsOperation>(operation: K, input: import("./cloud/intervals-routes.js").IntervalsParameters[K]) => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/expected-intervals.js").IntervalsWireResponses[K] & import("../../cloud/types.js").Json>>;
        athlete: Readonly<{
            get: () => Promise<import("./cloud/expected-intervals.js").IntervalsWireWithSportSettings & import("../../cloud/types.js").Json>;
            profile: () => Promise<import("./cloud/expected-intervals.js").IntervalsWireAthleteProfile & import("../../cloud/types.js").Json>;
            connections: () => Promise<import("./cloud/expected-intervals.js").IntervalsWireAthleteConnections & import("../../cloud/types.js").Json>;
            sportSettings: () => Promise<readonly import("./cloud/expected-intervals.js").IntervalsWireSportSettings[] & import("../../cloud/types.js").Json>;
            trainingPlan: () => Promise<import("./cloud/expected-intervals.js").IntervalsWireAthleteTrainingPlan & import("../../cloud/types.js").Json>;
            gear: () => Promise<readonly import("./cloud/expected-intervals.js").IntervalsWireGear[] & import("../../cloud/types.js").Json>;
            routes: () => Promise<readonly import("./cloud/expected-intervals.js").IntervalsWireWithCount[] & import("../../cloud/types.js").Json>;
            customItems: () => Promise<readonly import("./cloud/expected-intervals.js").IntervalsWireCustomItem[] & import("../../cloud/types.js").Json>;
        }>;
        activities: Readonly<{
            list: (input: import("./cloud/intervals-routes.js").IntervalsParameters['listActivities']) => Promise<readonly import("./cloud/expected-intervals.js").IntervalsWireActivity[] & import("../../cloud/types.js").Json>;
            get: (activityId: string) => Promise<(import("./cloud/expected-intervals.js").IntervalsWireActivity | import("./cloud/expected-intervals.js").IntervalsWireActivityWithIntervals | import("./cloud/expected-intervals.js").IntervalsWireHidden) & import("../../cloud/types.js").Json>;
            streams: (activityId: string, input?: Omit<import("./cloud/intervals-routes.js").IntervalsParameters['getActivityStreams'], 'id'>) => Promise<readonly import("./cloud/expected-intervals.js").IntervalsWireActivityStream[] & import("../../cloud/types.js").Json>;
            intervals: (activityId: string) => Promise<import("./cloud/expected-intervals.js").IntervalsWireIntervalsDTO & import("../../cloud/types.js").Json>;
        }>;
        wellness: Readonly<{
            list: (input?: import("./cloud/intervals-routes.js").IntervalsParameters['listWellnessRecords']) => Promise<readonly import("./cloud/expected-intervals.js").IntervalsWireWellness[] & import("../../cloud/types.js").Json>;
            get: (date: string) => Promise<import("./cloud/expected-intervals.js").IntervalsWireWellness & import("../../cloud/types.js").Json>;
        }>;
        calendar: Readonly<{
            list: (input?: import("./cloud/intervals-routes.js").IntervalsParameters['listEvents']) => Promise<readonly import("./cloud/expected-intervals.js").IntervalsWireEvent[] & import("../../cloud/types.js").Json>;
            get: (eventId: number) => Promise<import("./cloud/expected-intervals.js").IntervalsWireEvent & import("../../cloud/types.js").Json>;
            tags: () => Promise<readonly string[] & import("../../cloud/types.js").Json>;
        }>;
        library: Readonly<{
            folders: () => Promise<readonly import("./cloud/expected-intervals.js").IntervalsWireFolder[] & import("../../cloud/types.js").Json>;
            workouts: () => Promise<readonly import("./cloud/expected-intervals.js").IntervalsWireWorkout[] & import("../../cloud/types.js").Json>;
            workout: (workoutId: number) => Promise<import("./cloud/expected-intervals.js").IntervalsWireWorkout & import("../../cloud/types.js").Json>;
            tags: () => Promise<readonly string[] & import("../../cloud/types.js").Json>;
        }>;
    }>;
    setup: () => {
        readonly status: 'ready';
        readonly session: Readonly<{
            read: <K extends import("./cloud/intervals-routes.js").IntervalsOperation>(operation: K, input: import("./cloud/intervals-routes.js").IntervalsParameters[K]) => Promise<import("../../cloud/types.js").CloudResponse<import("./cloud/expected-intervals.js").IntervalsWireResponses[K] & import("../../cloud/types.js").Json>>;
            athlete: Readonly<{
                get: () => Promise<import("./cloud/expected-intervals.js").IntervalsWireWithSportSettings & import("../../cloud/types.js").Json>;
                profile: () => Promise<import("./cloud/expected-intervals.js").IntervalsWireAthleteProfile & import("../../cloud/types.js").Json>;
                connections: () => Promise<import("./cloud/expected-intervals.js").IntervalsWireAthleteConnections & import("../../cloud/types.js").Json>;
                sportSettings: () => Promise<readonly import("./cloud/expected-intervals.js").IntervalsWireSportSettings[] & import("../../cloud/types.js").Json>;
                trainingPlan: () => Promise<import("./cloud/expected-intervals.js").IntervalsWireAthleteTrainingPlan & import("../../cloud/types.js").Json>;
                gear: () => Promise<readonly import("./cloud/expected-intervals.js").IntervalsWireGear[] & import("../../cloud/types.js").Json>;
                routes: () => Promise<readonly import("./cloud/expected-intervals.js").IntervalsWireWithCount[] & import("../../cloud/types.js").Json>;
                customItems: () => Promise<readonly import("./cloud/expected-intervals.js").IntervalsWireCustomItem[] & import("../../cloud/types.js").Json>;
            }>;
            activities: Readonly<{
                list: (input: import("./cloud/intervals-routes.js").IntervalsParameters['listActivities']) => Promise<readonly import("./cloud/expected-intervals.js").IntervalsWireActivity[] & import("../../cloud/types.js").Json>;
                get: (activityId: string) => Promise<(import("./cloud/expected-intervals.js").IntervalsWireActivity | import("./cloud/expected-intervals.js").IntervalsWireActivityWithIntervals | import("./cloud/expected-intervals.js").IntervalsWireHidden) & import("../../cloud/types.js").Json>;
                streams: (activityId: string, input?: Omit<import("./cloud/intervals-routes.js").IntervalsParameters['getActivityStreams'], 'id'>) => Promise<readonly import("./cloud/expected-intervals.js").IntervalsWireActivityStream[] & import("../../cloud/types.js").Json>;
                intervals: (activityId: string) => Promise<import("./cloud/expected-intervals.js").IntervalsWireIntervalsDTO & import("../../cloud/types.js").Json>;
            }>;
            wellness: Readonly<{
                list: (input?: import("./cloud/intervals-routes.js").IntervalsParameters['listWellnessRecords']) => Promise<readonly import("./cloud/expected-intervals.js").IntervalsWireWellness[] & import("../../cloud/types.js").Json>;
                get: (date: string) => Promise<import("./cloud/expected-intervals.js").IntervalsWireWellness & import("../../cloud/types.js").Json>;
            }>;
            calendar: Readonly<{
                list: (input?: import("./cloud/intervals-routes.js").IntervalsParameters['listEvents']) => Promise<readonly import("./cloud/expected-intervals.js").IntervalsWireEvent[] & import("../../cloud/types.js").Json>;
                get: (eventId: number) => Promise<import("./cloud/expected-intervals.js").IntervalsWireEvent & import("../../cloud/types.js").Json>;
                tags: () => Promise<readonly string[] & import("../../cloud/types.js").Json>;
            }>;
            library: Readonly<{
                folders: () => Promise<readonly import("./cloud/expected-intervals.js").IntervalsWireFolder[] & import("../../cloud/types.js").Json>;
                workouts: () => Promise<readonly import("./cloud/expected-intervals.js").IntervalsWireWorkout[] & import("../../cloud/types.js").Json>;
                workout: (workoutId: number) => Promise<import("./cloud/expected-intervals.js").IntervalsWireWorkout & import("../../cloud/types.js").Json>;
                tags: () => Promise<readonly string[] & import("../../cloud/types.js").Json>;
            }>;
        }>;
    };
    getSleep: (query?: Parameters<typeof client.wellness.list>[0]) => Promise<import("../../api/types.js").HealthPayload<readonly import("./cloud/expected-intervals.js").IntervalsWireWellness[] & import("../../cloud/types.js").Json, readonly import("./cloud/expected-intervals.js").IntervalsWireWellness[] & import("../../cloud/types.js").Json, import("../../api/types.js").HealthStandardProjection>>;
    getHeartRate: (query?: Parameters<typeof client.wellness.list>[0]) => Promise<import("../../api/types.js").HealthPayload<readonly import("./cloud/expected-intervals.js").IntervalsWireWellness[] & import("../../cloud/types.js").Json, readonly import("./cloud/expected-intervals.js").IntervalsWireWellness[] & import("../../cloud/types.js").Json, import("../../api/types.js").HealthStandardProjection>>;
    getHrv: (query?: Parameters<typeof client.wellness.list>[0]) => Promise<import("../../api/types.js").HealthPayload<readonly import("./cloud/expected-intervals.js").IntervalsWireWellness[] & import("../../cloud/types.js").Json, readonly import("./cloud/expected-intervals.js").IntervalsWireWellness[] & import("../../cloud/types.js").Json, import("../../api/types.js").HealthStandardProjection>>;
    getActivity: (query: Parameters<typeof client.activities.list>[0]) => Promise<import("../../api/types.js").HealthPayload<readonly import("./cloud/expected-intervals.js").IntervalsWireActivity[] & import("../../cloud/types.js").Json, readonly import("./cloud/expected-intervals.js").IntervalsWireActivity[] & import("../../cloud/types.js").Json, import("../../api/types.js").HealthStandardProjection>>;
    getProfile: () => Promise<import("../../api/types.js").HealthPayload<import("./cloud/expected-intervals.js").IntervalsWireWithSportSettings & import("../../cloud/types.js").Json, import("./cloud/expected-intervals.js").IntervalsWireWithSportSettings & import("../../cloud/types.js").Json, import("../../api/types.js").HealthStandardProjection>>;
}>;
