import { createUltrahumanPersonalClient } from './cloud/client.js';
import type { UltrahumanDayQuery, UltrahumanRecordingQuery } from './cloud/client.js';
/** Ring/CGM calendar reads; each named getter makes one native daily read and returns selected native metric objects alongside the complete raw envelope. */
export declare function ultrahumanDevice(client: ReturnType<typeof createUltrahumanPersonalClient>): Readonly<{
    id: string;
    transport: 'cloud';
    api: Readonly<{
        daily(input: UltrahumanDayQuery): Promise<import("./cloud/models.js").UltrahumanDailyResponse>;
        home(input: import("./cloud/client.js").UltrahumanHomeQuery): Promise<import("./cloud/models.js").UltrahumanHomeMetricsResponse>;
        ppgRecordings(input?: UltrahumanRecordingQuery): Promise<import("./cloud/models.js").UltrahumanPpgRecordingsResponse>;
        bloodReports(input: import("./cloud/client.js").UltrahumanReportsQuery): Promise<import("./cloud/models.js").UltrahumanBloodReportsResponse>;
        bloodReport(reportId: string | number): Promise<import("./cloud/models.js").UltrahumanBloodReportResponse>;
    }>;
    setup: () => {
        readonly status: 'ready';
        readonly session: Readonly<{
            daily(input: UltrahumanDayQuery): Promise<import("./cloud/models.js").UltrahumanDailyResponse>;
            home(input: import("./cloud/client.js").UltrahumanHomeQuery): Promise<import("./cloud/models.js").UltrahumanHomeMetricsResponse>;
            ppgRecordings(input?: UltrahumanRecordingQuery): Promise<import("./cloud/models.js").UltrahumanPpgRecordingsResponse>;
            bloodReports(input: import("./cloud/client.js").UltrahumanReportsQuery): Promise<import("./cloud/models.js").UltrahumanBloodReportsResponse>;
            bloodReport(reportId: string | number): Promise<import("./cloud/models.js").UltrahumanBloodReportResponse>;
        }>;
    };
    getSleep: (input: UltrahumanDayQuery) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/models.js").UltrahumanMetricSelection<"deep_sleep" | "full_sleep_cycles" | "light_sleep" | "rem_sleep" | "restorative_sleep" | "sleep" | "sleep_efficiency" | "sleep_score" | "time_in_bed" | "tosses_and_turns" | "total_sleep">, import("./cloud/models.js").UltrahumanDailyResponse, never>>;
    getHeartRate: (input: UltrahumanDayQuery) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/models.js").UltrahumanMetricSelection<"hr" | "night_rhr" | "sleep_rhr">, import("./cloud/models.js").UltrahumanDailyResponse, never>>;
    getHrv: (input: UltrahumanDayQuery) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/models.js").UltrahumanMetricSelection<"avg_sleep_hrv" | "hrv">, import("./cloud/models.js").UltrahumanDailyResponse, never>>;
    getSteps: (input: UltrahumanDayQuery) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/models.js").UltrahumanMetricSelection<"steps">, import("./cloud/models.js").UltrahumanDailyResponse, never>>;
    getActivity: (input: UltrahumanDayQuery) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/models.js").UltrahumanMetricSelection<"active_minutes" | "motion" | "movement_index" | "vo2_max">, import("./cloud/models.js").UltrahumanDailyResponse, never>>;
    getTemperature: (input: UltrahumanDayQuery) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/models.js").UltrahumanMetricSelection<"average_body_temperature" | "temp" | "temperature_deviation">, import("./cloud/models.js").UltrahumanDailyResponse, never>>;
    getGlucose: (input: UltrahumanDayQuery) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/models.js").UltrahumanMetricSelection<"average_glucose" | "glucose" | "glucose_variability" | "hba1c" | "metabolic_score" | "time_in_target">, import("./cloud/models.js").UltrahumanDailyResponse, never>>;
    getOxygenSaturation: (input: UltrahumanDayQuery) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/models.js").UltrahumanMetricSelection<"spo2">, import("./cloud/models.js").UltrahumanDailyResponse, never>>;
    /** Native PPG recording/session list, not a live waveform. Download and incremental parsing are explicit native tools. */
    getPpg: (input?: UltrahumanRecordingQuery) => Promise<import("../../api/types.js").HealthPayload<import("./cloud/models.js").UltrahumanPpgRecordingsResponse, import("./cloud/models.js").UltrahumanPpgRecordingsResponse, import("../../api/types.js").HealthStandardProjection>>;
}>;
