import type { createMyFitnessPalDataClient } from './cloud/myfitnesspal.js';
/** Existing approved MyFitnessPal clients only. Parameters retain the exact native field-selection and pagination contract. */
export declare function myFitnessPalDevice(client: ReturnType<typeof createMyFitnessPalDataClient>): Readonly<{
    id: string;
    transport: 'cloud';
    api: Readonly<{
        user: () => Promise<import("./cloud/myfitnesspal-models.js").MyFitnessPalItem<import("./cloud/myfitnesspal-models.js").MyFitnessPalUser>>;
        measurements: (p: import("./cloud/myfitnesspal.js").MyFitnessPalCollectionOptions) => Promise<import("./cloud/myfitnesspal.js").MyFitnessPalPage<import("./cloud/myfitnesspal-models.js").MyFitnessPalMeasurement>>;
        measurement: (measurementId: string) => Promise<import("./cloud/myfitnesspal-models.js").MyFitnessPalItem<import("./cloud/myfitnesspal-models.js").MyFitnessPalMeasurement>>;
        diary: (p: import("./cloud/myfitnesspal.js").MyFitnessPalCollectionOptions) => Promise<import("./cloud/myfitnesspal.js").MyFitnessPalPage<import("./cloud/myfitnesspal-models.js").MyFitnessPalDiary>>;
        entry: (entryId: string) => Promise<import("./cloud/myfitnesspal-models.js").MyFitnessPalItem<import("./cloud/myfitnesspal-models.js").MyFitnessPalDiary> | import("./cloud/myfitnesspal-models.js").MyFitnessPalItems<import("./cloud/myfitnesspal-models.js").MyFitnessPalDiary>>;
        water: (d: string) => Promise<import("./cloud/myfitnesspal-models.js").MyFitnessPalWater>;
        exercise: (exerciseId: string, version?: string) => Promise<import("./cloud/myfitnesspal-models.js").MyFitnessPalItem<import("./cloud/myfitnesspal-models.js").MyFitnessPalExercise>>;
        subscriptions: (p?: {
            readonly pageToken?: string;
            readonly maxItems?: number;
        }) => Promise<import("./cloud/myfitnesspal.js").MyFitnessPalPage<import("./cloud/myfitnesspal-models.js").MyFitnessPalSubscription>>;
        subscription: (subscriptionId: string) => Promise<import("./cloud/myfitnesspal-models.js").MyFitnessPalItem<import("./cloud/myfitnesspal-models.js").MyFitnessPalSubscription>>;
    }>;
    setup: () => {
        readonly status: 'ready';
        readonly session: Readonly<{
            user: () => Promise<import("./cloud/myfitnesspal-models.js").MyFitnessPalItem<import("./cloud/myfitnesspal-models.js").MyFitnessPalUser>>;
            measurements: (p: import("./cloud/myfitnesspal.js").MyFitnessPalCollectionOptions) => Promise<import("./cloud/myfitnesspal.js").MyFitnessPalPage<import("./cloud/myfitnesspal-models.js").MyFitnessPalMeasurement>>;
            measurement: (measurementId: string) => Promise<import("./cloud/myfitnesspal-models.js").MyFitnessPalItem<import("./cloud/myfitnesspal-models.js").MyFitnessPalMeasurement>>;
            diary: (p: import("./cloud/myfitnesspal.js").MyFitnessPalCollectionOptions) => Promise<import("./cloud/myfitnesspal.js").MyFitnessPalPage<import("./cloud/myfitnesspal-models.js").MyFitnessPalDiary>>;
            entry: (entryId: string) => Promise<import("./cloud/myfitnesspal-models.js").MyFitnessPalItem<import("./cloud/myfitnesspal-models.js").MyFitnessPalDiary> | import("./cloud/myfitnesspal-models.js").MyFitnessPalItems<import("./cloud/myfitnesspal-models.js").MyFitnessPalDiary>>;
            water: (d: string) => Promise<import("./cloud/myfitnesspal-models.js").MyFitnessPalWater>;
            exercise: (exerciseId: string, version?: string) => Promise<import("./cloud/myfitnesspal-models.js").MyFitnessPalItem<import("./cloud/myfitnesspal-models.js").MyFitnessPalExercise>>;
            subscriptions: (p?: {
                readonly pageToken?: string;
                readonly maxItems?: number;
            }) => Promise<import("./cloud/myfitnesspal.js").MyFitnessPalPage<import("./cloud/myfitnesspal-models.js").MyFitnessPalSubscription>>;
            subscription: (subscriptionId: string) => Promise<import("./cloud/myfitnesspal-models.js").MyFitnessPalItem<import("./cloud/myfitnesspal-models.js").MyFitnessPalSubscription>>;
        }>;
    };
    getNutrition: (query: Parameters<typeof client.diary>[0]) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/myfitnesspal.js").MyFitnessPalPage<import("./cloud/myfitnesspal-models.js").MyFitnessPalDiary>, import("./cloud/myfitnesspal.js").MyFitnessPalPage<import("./cloud/myfitnesspal-models.js").MyFitnessPalDiary>, import("../../api/types.js").HealthStandardProjection>>;
    getWeight: (query: Parameters<typeof client.measurements>[0]) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/myfitnesspal.js").MyFitnessPalPage<import("./cloud/myfitnesspal-models.js").MyFitnessPalMeasurement>, import("./cloud/myfitnesspal.js").MyFitnessPalPage<import("./cloud/myfitnesspal-models.js").MyFitnessPalMeasurement>, import("../../api/types.js").HealthStandardProjection>>;
    getHydration: (query: Parameters<typeof client.water>[0]) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/myfitnesspal-models.js").MyFitnessPalWater, import("./cloud/myfitnesspal-models.js").MyFitnessPalWater, import("../../api/types.js").HealthStandardProjection>>;
    getProfile: () => Promise<import("../../api/types.js").HealthPayload<import("./cloud/myfitnesspal-models.js").MyFitnessPalItem<import("./cloud/myfitnesspal-models.js").MyFitnessPalUser>, import("./cloud/myfitnesspal-models.js").MyFitnessPalItem<import("./cloud/myfitnesspal-models.js").MyFitnessPalUser>, import("../../api/types.js").HealthStandardProjection>>;
}>;
