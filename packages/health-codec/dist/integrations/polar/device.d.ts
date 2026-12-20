import type { createPolarAccessLinkClient, PolarDateRange, PolarExerciseOptions } from './cloud/polar-accesslink.js';
/** Polar cloud history. Biosensing ECG/SpO2 require supported hardware and upstream access; no streaming or PPG is implied. */
export declare function polarAccessLinkDevice(client: ReturnType<typeof createPolarAccessLinkClient>): Readonly<{
    id: string;
    transport: 'cloud';
    api: import("../../cloud/types.js").CloudTypedClient<Readonly<{
        user: () => Promise<import("../../cloud/types.js").Json>;
        register: (memberId: string) => Promise<import("../../cloud/types.js").Json>;
        unregister: () => Promise<import("../../cloud/types.js").Json>;
        physicalInfo: () => Promise<import("../../cloud/types.js").Json>;
        exercises: (input?: PolarExerciseOptions) => Promise<import("../../cloud/types.js").Json>;
        exercise: (id: string, input?: PolarExerciseOptions) => Promise<import("../../cloud/types.js").Json>;
        exportExercise: (id: string, format: import("./cloud/polar-accesslink.js").PolarExportFormat) => Promise<{
            bytes: Uint8Array<ArrayBuffer>;
            contentType: string;
        }>;
        activities: (input?: import("./cloud/polar-accesslink.js").PolarActivityOptions) => Promise<import("../../cloud/types.js").Json>;
        activity: (d: string, input?: Omit<import("./cloud/polar-accesslink.js").PolarActivityOptions, 'from' | 'to'>) => Promise<import("../../cloud/types.js").Json>;
        activitySamples: (input?: PolarDateRange) => Promise<import("../../cloud/types.js").Json>;
        activitySamplesForDate: (d: string) => Promise<import("../../cloud/types.js").Json>;
        sleep: () => Promise<import("../../cloud/types.js").Json>;
        sleepForDate: (d: string) => Promise<import("../../cloud/types.js").Json>;
        availableSleep: () => Promise<import("../../cloud/types.js").Json>;
        nightlyRecharge: () => Promise<import("../../cloud/types.js").Json>;
        nightlyRechargeForDate: (d: string) => Promise<import("../../cloud/types.js").Json>;
        continuousHeartRate: (input: PolarDateRange) => Promise<import("../../cloud/types.js").Json>;
        continuousHeartRateForDate: (d: string) => Promise<import("../../cloud/types.js").Json>;
        cardioLoad: () => Promise<import("../../cloud/types.js").Json>;
        cardioLoadForDate: (d: string) => Promise<import("../../cloud/types.js").Json>;
        cardioLoadRange: (input: PolarDateRange) => Promise<import("../../cloud/types.js").Json>;
        cardioLoadDays: (days: number) => Promise<import("../../cloud/types.js").Json>;
        cardioLoadMonths: (months: number) => Promise<import("../../cloud/types.js").Json>;
        alertness: (input?: PolarDateRange) => Promise<import("../../cloud/types.js").Json>;
        circadianBedtime: (input?: PolarDateRange) => Promise<import("../../cloud/types.js").Json>;
        bodyTemperature: (input?: PolarDateRange) => Promise<import("../../cloud/types.js").Json>;
        skinTemperature: (input?: PolarDateRange) => Promise<import("../../cloud/types.js").Json>;
        skinContacts: (input?: PolarDateRange) => Promise<import("../../cloud/types.js").Json>;
        ecg: (input?: PolarDateRange) => Promise<import("../../cloud/types.js").Json>;
        spo2: (input?: PolarDateRange) => Promise<import("../../cloud/types.js").Json>;
        legacy: Readonly<{
            create: (kind: import("./cloud/polar-accesslink.js").PolarTransactionKind) => Promise<import("../../cloud/types.js").Json>;
            list: (kind: import("./cloud/polar-accesslink.js").PolarTransactionKind, tx: string | number) => Promise<import("../../cloud/types.js").Json>;
            commit: (kind: import("./cloud/polar-accesslink.js").PolarTransactionKind, tx: string | number) => Promise<import("../../cloud/types.js").Json>;
            read: (kind: import("./cloud/polar-accesslink.js").PolarTransactionKind, tx: string | number, id: string | number) => Promise<import("../../cloud/types.js").Json>;
            activitySteps: (tx: string | number, id: string | number) => Promise<import("../../cloud/types.js").Json>;
            activityZones: (tx: string | number, id: string | number) => Promise<import("../../cloud/types.js").Json>;
            heartRateZones: (tx: string | number, id: string | number) => Promise<import("../../cloud/types.js").Json>;
            availableSamples: (tx: string | number, id: string | number) => Promise<import("../../cloud/types.js").Json>;
            sample: (tx: string | number, id: string | number, type: number) => Promise<import("../../cloud/types.js").Json>;
            export: (tx: string | number, id: string | number, format: import("./cloud/polar-accesslink.js").PolarExportFormat, includePauseTimes?: boolean) => Promise<{
                bytes: Uint8Array<ArrayBuffer>;
                contentType: string;
            }>;
        }>;
    }>, import("./cloud/polar-accesslink.js").PolarAccessLinkReadOutputs>;
    setup: () => {
        readonly status: 'ready';
        readonly session: import("../../cloud/types.js").CloudTypedClient<Readonly<{
            user: () => Promise<import("../../cloud/types.js").Json>;
            register: (memberId: string) => Promise<import("../../cloud/types.js").Json>;
            unregister: () => Promise<import("../../cloud/types.js").Json>;
            physicalInfo: () => Promise<import("../../cloud/types.js").Json>;
            exercises: (input?: PolarExerciseOptions) => Promise<import("../../cloud/types.js").Json>;
            exercise: (id: string, input?: PolarExerciseOptions) => Promise<import("../../cloud/types.js").Json>;
            exportExercise: (id: string, format: import("./cloud/polar-accesslink.js").PolarExportFormat) => Promise<{
                bytes: Uint8Array<ArrayBuffer>;
                contentType: string;
            }>;
            activities: (input?: import("./cloud/polar-accesslink.js").PolarActivityOptions) => Promise<import("../../cloud/types.js").Json>;
            activity: (d: string, input?: Omit<import("./cloud/polar-accesslink.js").PolarActivityOptions, 'from' | 'to'>) => Promise<import("../../cloud/types.js").Json>;
            activitySamples: (input?: PolarDateRange) => Promise<import("../../cloud/types.js").Json>;
            activitySamplesForDate: (d: string) => Promise<import("../../cloud/types.js").Json>;
            sleep: () => Promise<import("../../cloud/types.js").Json>;
            sleepForDate: (d: string) => Promise<import("../../cloud/types.js").Json>;
            availableSleep: () => Promise<import("../../cloud/types.js").Json>;
            nightlyRecharge: () => Promise<import("../../cloud/types.js").Json>;
            nightlyRechargeForDate: (d: string) => Promise<import("../../cloud/types.js").Json>;
            continuousHeartRate: (input: PolarDateRange) => Promise<import("../../cloud/types.js").Json>;
            continuousHeartRateForDate: (d: string) => Promise<import("../../cloud/types.js").Json>;
            cardioLoad: () => Promise<import("../../cloud/types.js").Json>;
            cardioLoadForDate: (d: string) => Promise<import("../../cloud/types.js").Json>;
            cardioLoadRange: (input: PolarDateRange) => Promise<import("../../cloud/types.js").Json>;
            cardioLoadDays: (days: number) => Promise<import("../../cloud/types.js").Json>;
            cardioLoadMonths: (months: number) => Promise<import("../../cloud/types.js").Json>;
            alertness: (input?: PolarDateRange) => Promise<import("../../cloud/types.js").Json>;
            circadianBedtime: (input?: PolarDateRange) => Promise<import("../../cloud/types.js").Json>;
            bodyTemperature: (input?: PolarDateRange) => Promise<import("../../cloud/types.js").Json>;
            skinTemperature: (input?: PolarDateRange) => Promise<import("../../cloud/types.js").Json>;
            skinContacts: (input?: PolarDateRange) => Promise<import("../../cloud/types.js").Json>;
            ecg: (input?: PolarDateRange) => Promise<import("../../cloud/types.js").Json>;
            spo2: (input?: PolarDateRange) => Promise<import("../../cloud/types.js").Json>;
            legacy: Readonly<{
                create: (kind: import("./cloud/polar-accesslink.js").PolarTransactionKind) => Promise<import("../../cloud/types.js").Json>;
                list: (kind: import("./cloud/polar-accesslink.js").PolarTransactionKind, tx: string | number) => Promise<import("../../cloud/types.js").Json>;
                commit: (kind: import("./cloud/polar-accesslink.js").PolarTransactionKind, tx: string | number) => Promise<import("../../cloud/types.js").Json>;
                read: (kind: import("./cloud/polar-accesslink.js").PolarTransactionKind, tx: string | number, id: string | number) => Promise<import("../../cloud/types.js").Json>;
                activitySteps: (tx: string | number, id: string | number) => Promise<import("../../cloud/types.js").Json>;
                activityZones: (tx: string | number, id: string | number) => Promise<import("../../cloud/types.js").Json>;
                heartRateZones: (tx: string | number, id: string | number) => Promise<import("../../cloud/types.js").Json>;
                availableSamples: (tx: string | number, id: string | number) => Promise<import("../../cloud/types.js").Json>;
                sample: (tx: string | number, id: string | number, type: number) => Promise<import("../../cloud/types.js").Json>;
                export: (tx: string | number, id: string | number, format: import("./cloud/polar-accesslink.js").PolarExportFormat, includePauseTimes?: boolean) => Promise<{
                    bytes: Uint8Array<ArrayBuffer>;
                    contentType: string;
                }>;
            }>;
        }>, import("./cloud/polar-accesslink.js").PolarAccessLinkReadOutputs>;
    };
    getSleep: () => Promise<import("../../api/types.js").HealthPayload<import("./cloud/expected-polar-accesslink.js").PolarAccessLinkWirenights & import("../../cloud/types.js").Json, import("./cloud/expected-polar-accesslink.js").PolarAccessLinkWirenights & import("../../cloud/types.js").Json, import("../../api/types.js").HealthStandardProjection>>;
    getHeartRate: (range: PolarDateRange) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/expected-polar-accesslink.js").PolarAccessLinkWirecontinuous_heartrate & import("../../cloud/types.js").Json, import("./cloud/expected-polar-accesslink.js").PolarAccessLinkWirecontinuous_heartrate & import("../../cloud/types.js").Json, import("../../api/types.js").HealthStandardProjection>>;
    getActivity: (query?: PolarExerciseOptions) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/expected-polar-accesslink.js").PolarAccessLinkWireexercisesHashId & import("../../cloud/types.js").Json, import("./cloud/expected-polar-accesslink.js").PolarAccessLinkWireexercisesHashId & import("../../cloud/types.js").Json, import("../../api/types.js").HealthStandardProjection>>;
    getSteps: (range?: PolarDateRange) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/expected-polar-accesslink.js").PolarAccessLinkWirearray_of_activity_day_with_samples & import("../../cloud/types.js").Json, import("./cloud/expected-polar-accesslink.js").PolarAccessLinkWirearray_of_activity_day_with_samples & import("../../cloud/types.js").Json, import("../../api/types.js").HealthStandardProjection>>;
    getEcg: (range?: PolarDateRange) => Promise<import("../../api/types.js").HealthPayload<(readonly import("./cloud/expected-polar-accesslink.js").PolarAccessLinkWireecg_test_result[] & (string | number | boolean | import("../../cloud/types.js").Json[] | {
        [key: string]: import("../../cloud/types.js").Json;
    })) | null, (readonly import("./cloud/expected-polar-accesslink.js").PolarAccessLinkWireecg_test_result[] & (string | number | boolean | import("../../cloud/types.js").Json[] | {
        [key: string]: import("../../cloud/types.js").Json;
    })) | null, import("../../api/types.js").HealthStandardProjection>>;
    getTemperature: (range?: PolarDateRange) => Promise<import("../../api/types.js").HealthPayload<(readonly import("./cloud/expected-polar-accesslink.js").PolarAccessLinkWirebody_temperature_period[] & (string | number | boolean | import("../../cloud/types.js").Json[] | {
        [key: string]: import("../../cloud/types.js").Json;
    })) | null, (readonly import("./cloud/expected-polar-accesslink.js").PolarAccessLinkWirebody_temperature_period[] & (string | number | boolean | import("../../cloud/types.js").Json[] | {
        [key: string]: import("../../cloud/types.js").Json;
    })) | null, import("../../api/types.js").HealthStandardProjection>>;
    getOxygenSaturation: (range?: PolarDateRange) => Promise<import("../../api/types.js").HealthPayload<(readonly import("./cloud/expected-polar-accesslink.js").PolarAccessLinkWirespo2_test_result[] & (string | number | boolean | import("../../cloud/types.js").Json[] | {
        [key: string]: import("../../cloud/types.js").Json;
    })) | null, (readonly import("./cloud/expected-polar-accesslink.js").PolarAccessLinkWirespo2_test_result[] & (string | number | boolean | import("../../cloud/types.js").Json[] | {
        [key: string]: import("../../cloud/types.js").Json;
    })) | null, import("../../api/types.js").HealthStandardProjection>>;
    getProfile: () => Promise<import("../../api/types.js").HealthPayload<(import("./cloud/expected-polar-accesslink.js").PolarAccessLinkWireuser & (string | number | boolean | import("../../cloud/types.js").Json[] | {
        [key: string]: import("../../cloud/types.js").Json;
    })) | null, (import("./cloud/expected-polar-accesslink.js").PolarAccessLinkWireuser & (string | number | boolean | import("../../cloud/types.js").Json[] | {
        [key: string]: import("../../cloud/types.js").Json;
    })) | null, import("../../api/types.js").HealthStandardProjection>>;
}>;
