/** Read/export-only official COROS MCP tool catalog audited 2026-10-22. */
export declare const corosReadTools: {
    readonly querySportRecords: {
        readonly description: 'Find activities by date, sport, distance, duration, average pace, and location for detail queries, segment analysis, or FIT downloads.';
        readonly properties: {
            readonly startDate: {
                readonly kind: 'string';
                readonly description: 'Start date in yyyyMMdd format; pass "" to use six days before the end date.';
            };
            readonly endDate: {
                readonly kind: 'string';
                readonly description: 'End date in yyyyMMdd format; pass "" to use today in the COROS account timezone.';
            };
            readonly sportTypeCodes: {
                readonly kind: 'integer[]';
                readonly description: 'List of activity sport codes; pass [65535] to include all sports.';
            };
            readonly minDistanceKm: {
                readonly kind: 'number';
                readonly description: 'Minimum distance in km; pass 0 to disable this filter.';
            };
            readonly maxDistanceKm: {
                readonly kind: 'number';
                readonly description: 'Maximum distance in km; pass 0 to disable this filter.';
            };
            readonly minDurationMinutes: {
                readonly kind: 'integer';
                readonly description: 'Minimum duration in minutes; pass 0 to disable this filter.';
            };
            readonly maxDurationMinutes: {
                readonly kind: 'integer';
                readonly description: 'Maximum duration in minutes; pass 0 to disable this filter.';
            };
            readonly maxAveragePace: {
                readonly kind: 'string';
                readonly description: 'Maximum average pace, such as 5:30 for 5 minutes 30 seconds/km; pass "" to disable this filter.';
            };
            readonly locationKeyword: {
                readonly kind: 'string';
                readonly description: 'Location keyword; pass "" to disable this filter.';
            };
            readonly limit: {
                readonly kind: 'integer';
                readonly description: 'Maximum records to return; use 20 when no count is specified.';
            };
        };
        readonly required: readonly ['startDate', 'endDate', 'sportTypeCodes', 'minDistanceKm', 'maxDistanceKm', 'minDurationMinutes', 'maxDurationMinutes', 'maxAveragePace', 'locationKeyword', 'limit'];
        readonly exports: false;
    };
    readonly getActivityDetail: {
        readonly description: 'View detailed data for one completed activity.';
        readonly properties: {
            readonly labelId: {
                readonly kind: 'string';
                readonly description: 'Activity identifier obtained from the activity list.';
            };
            readonly sportType: {
                readonly kind: 'integer';
                readonly description: 'Sport code for that activity; use the value returned with the activity.';
            };
        };
        readonly required: readonly ['labelId', 'sportType'];
        readonly exports: false;
    };
    readonly analyzeActivityDetail: {
        readonly description: 'Summarize the main metrics of one activity in English, with a conclusion, key findings, and a recommendation.';
        readonly properties: {
            readonly labelId: {
                readonly kind: 'string';
                readonly description: 'Activity identifier obtained from the activity list.';
            };
            readonly sportType: {
                readonly kind: 'integer';
                readonly description: 'Sport code for that activity; use the value returned with the activity.';
            };
            readonly focus: {
                readonly kind: 'string';
                readonly description: 'Summary focus: pace/speed keywords or heart rate/hr keywords, case-insensitive. Pass "" when no focus is specified.';
            };
        };
        readonly required: readonly ['labelId', 'sportType', 'focus'];
        readonly exports: false;
    };
    readonly queryActivityLapData: {
        readonly description: 'Query the recorded laps or segments of an activity.';
        readonly properties: {
            readonly labelId: {
                readonly kind: 'string';
                readonly description: 'Activity identifier obtained from the activity list.';
            };
            readonly sportType: {
                readonly kind: 'integer';
                readonly description: 'Sport code for that activity; use the value returned with the activity.';
            };
        };
        readonly required: readonly ['labelId', 'sportType'];
        readonly exports: false;
    };
    readonly queryCustomActivityLapData: {
        readonly description: 'Query data for a selected time window within one activity, such as the last five minutes.';
        readonly properties: {
            readonly labelId: {
                readonly kind: 'string';
                readonly description: 'Activity identifier obtained from the activity list.';
            };
            readonly sportType: {
                readonly kind: 'integer';
                readonly description: 'Sport code for that activity; use the value returned with the activity.';
            };
            readonly startTimestamp: {
                readonly kind: 'integer';
                readonly description: 'Start of the selected window as a Unix timestamp in seconds.';
            };
            readonly endTimestamp: {
                readonly kind: 'integer';
                readonly description: 'End of the selected window as a Unix timestamp in seconds.';
            };
        };
        readonly required: readonly ['labelId', 'sportType', 'startTimestamp', 'endTimestamp'];
        readonly exports: false;
    };
    readonly downloadActivityFitFiles: {
        readonly description: 'Download FIT files for one or more activities for analysis in clients that can receive and parse files.';
        readonly properties: {
            readonly labelId: {
                readonly kind: 'string';
                readonly description: 'Activity identifier for a single-activity query.';
            };
            readonly sportType: {
                readonly kind: 'integer';
                readonly description: 'Activity sport code; required when labelId is supplied.';
            };
            readonly startDate: {
                readonly kind: 'string';
                readonly description: 'Start date in yyyyMMdd format for a date-range query; defaults to today in the COROS account timezone.';
            };
            readonly endDate: {
                readonly kind: 'string';
                readonly description: 'End date in yyyyMMdd format; defaults to startDate.';
            };
            readonly limit: {
                readonly kind: 'integer';
                readonly description: 'Maximum files per call; defaults to 5, with a maximum of 10.';
            };
        };
        readonly required: readonly [];
        readonly exports: true;
    };
    readonly queryActivityFitFileDownloadUrls: {
        readonly description: 'Get original FIT file download links when the client cannot receive FIT files directly.';
        readonly properties: {
            readonly labelId: {
                readonly kind: 'string';
                readonly description: 'Activity identifier for a single-activity query.';
            };
            readonly sportType: {
                readonly kind: 'integer';
                readonly description: 'Activity sport code; required when labelId is supplied.';
            };
            readonly startDate: {
                readonly kind: 'string';
                readonly description: 'Start date in yyyyMMdd format for a date-range query; defaults to today in the COROS account timezone.';
            };
            readonly endDate: {
                readonly kind: 'string';
                readonly description: 'End date in yyyyMMdd format; defaults to startDate.';
            };
            readonly limit: {
                readonly kind: 'integer';
                readonly description: 'Maximum files per call; defaults to 5, with a maximum of 10.';
            };
        };
        readonly required: readonly [];
        readonly exports: true;
    };
    readonly queryDailyHealthData: {
        readonly description: 'Query overall daily health data for recent days.';
        readonly properties: {
            readonly days: {
                readonly kind: 'integer';
                readonly description: 'Number of recent days to query; defaults to 7.';
            };
        };
        readonly required: readonly [];
        readonly exports: false;
    };
    readonly querySleepOverview: {
        readonly description: 'Query sleep scores, main sleep, and naps.';
        readonly properties: {
            readonly startDate: {
                readonly kind: 'string';
                readonly description: 'Start date in yyyyMMdd format; when only endDate is supplied, query that date.';
            };
            readonly endDate: {
                readonly kind: 'string';
                readonly description: 'End date in yyyyMMdd format; defaults to startDate. If both dates are omitted, use days.';
            };
            readonly days: {
                readonly kind: 'integer';
                readonly description: 'Number of recent days to query; defaults to 7.';
            };
        };
        readonly required: readonly [];
        readonly exports: false;
    };
    readonly querySleepHrv: {
        readonly description: 'View heart rate variability (HRV) during sleep and its COROS assessment.';
        readonly properties: {
            readonly startDate: {
                readonly kind: 'string';
                readonly description: 'Start date in yyyyMMdd format. Pass "" to query only endDate; pass "" for both dates to query recent days.';
            };
            readonly endDate: {
                readonly kind: 'string';
                readonly description: 'End date in yyyyMMdd format. Pass "" to use startDate; if both dates are empty, use days.';
            };
            readonly days: {
                readonly kind: 'integer';
                readonly description: 'Number of recent days, up to 7; use 7 when no count is specified. Still required, but ignored when dates are specified.';
            };
        };
        readonly required: readonly ['startDate', 'endDate', 'days'];
        readonly exports: false;
    };
    readonly queryAvgHeartRate: {
        readonly description: 'Query daily average heart rate and trends.';
        readonly properties: {
            readonly startDate: {
                readonly kind: 'string';
                readonly description: 'Start date in yyyyMMdd format; when only endDate is supplied, query that date.';
            };
            readonly endDate: {
                readonly kind: 'string';
                readonly description: 'End date in yyyyMMdd format; defaults to startDate. If both dates are omitted, use days.';
            };
            readonly days: {
                readonly kind: 'integer';
                readonly description: 'Number of recent days to query; defaults to 7.';
            };
        };
        readonly required: readonly [];
        readonly exports: false;
    };
    readonly queryRestingHeartRate: {
        readonly description: 'Query resting heart rate for recent days.';
        readonly properties: {
            readonly days: {
                readonly kind: 'integer';
                readonly description: 'Number of recent days to query; defaults to 7.';
            };
        };
        readonly required: readonly [];
        readonly exports: false;
    };
    readonly queryStressLevel: {
        readonly description: 'Query daily average stress trends.';
        readonly properties: {
            readonly days: {
                readonly kind: 'integer';
                readonly description: 'Number of recent days to query; defaults to 7.';
            };
        };
        readonly required: readonly [];
        readonly exports: false;
    };
    readonly queryHealthCheckTimeSeries: {
        readonly description: 'Find the latest available complete wellness check.';
        readonly properties: {
            readonly startDate: {
                readonly kind: 'string';
                readonly description: 'Start date in yyyyMMdd format. Pass "" to query only endDate; pass "" for both dates to query recent days.';
            };
            readonly endDate: {
                readonly kind: 'string';
                readonly description: 'End date in yyyyMMdd format. Pass "" to use startDate; if both dates are empty, use days.';
            };
            readonly days: {
                readonly kind: 'integer';
                readonly description: 'Number of recent days, up to 7; use 7 when no count is specified. Still required, but ignored when dates are specified.';
            };
        };
        readonly required: readonly ['startDate', 'endDate', 'days'];
        readonly exports: false;
    };
    readonly queryStressTimeSeries: {
        readonly description: 'View stress changes over time for the selected dates.';
        readonly properties: {
            readonly startDate: {
                readonly kind: 'string';
                readonly description: 'Start date in yyyyMMdd format. Pass "" to query only endDate; pass "" for both dates to query recent days.';
            };
            readonly endDate: {
                readonly kind: 'string';
                readonly description: 'End date in yyyyMMdd format. Pass "" to use startDate; if both dates are empty, use days.';
            };
            readonly days: {
                readonly kind: 'integer';
                readonly description: 'Number of recent days, up to 7; use 1 when no count is specified. Still required, but ignored when dates are specified.';
            };
        };
        readonly required: readonly ['startDate', 'endDate', 'days'];
        readonly exports: false;
    };
    readonly queryRecoveryStatus: {
        readonly description: 'Query the current recovery level.';
        readonly properties: {};
        readonly required: readonly [];
        readonly exports: false;
    };
    readonly queryMenstruationCycles: {
        readonly description: 'Query menstrual status, phases, cycle ranges, and notes.';
        readonly properties: {
            readonly startDay: {
                readonly kind: 'integer';
                readonly description: 'Start date as an integer in yyyyMMdd format; omitted or 0 uses 30 days before today. Dates use the COROS account timezone.';
            };
            readonly endDay: {
                readonly kind: 'integer';
                readonly description: 'End date as an integer in yyyyMMdd format; omitted or 0 uses 365 days after today. Dates use the COROS account timezone.';
            };
        };
        readonly required: readonly [];
        readonly exports: false;
    };
    readonly queryFitnessAssessmentOverview: {
        readonly description: 'View current fitness and running ability assessments.';
        readonly properties: {};
        readonly required: readonly [];
        readonly exports: false;
    };
    readonly queryTrainingLoadAssessment: {
        readonly description: 'Review whether recent training load is appropriate.';
        readonly properties: {
            readonly days: {
                readonly kind: 'integer';
                readonly description: 'Number of recent days to query; defaults to 7.';
            };
        };
        readonly required: readonly [];
        readonly exports: false;
    };
    readonly queryTrainingSchedule: {
        readonly description: 'Query workouts scheduled for a day, the current week, or a date range.';
        readonly properties: {
            readonly startDate: {
                readonly kind: 'string';
                readonly description: 'Start date in yyyyMMdd format. Omitting both dates queries the current Monday–Sunday week.';
            };
            readonly endDate: {
                readonly kind: 'string';
                readonly description: 'End date in yyyyMMdd format. With only startDate, query that day; with only endDate, start from today. Reversed endpoints are swapped.';
            };
        };
        readonly required: readonly [];
        readonly exports: false;
    };
    readonly queryTrainingPlanLibrary: {
        readonly description: 'Find existing training plans by execution status, source, and length.';
        readonly properties: {
            readonly statusList: {
                readonly kind: 'integer[]';
                readonly description: '0=not started, 1=in progress, 2=completed; defaults to [1]. Use [0,1,2] for all statuses. An empty array is not allowed.';
            };
            readonly planType: {
                readonly kind: 'string';
                readonly description: 'Source filter: official, custom, or mcp.';
            };
            readonly weeks: {
                readonly kind: 'integer';
                readonly description: 'Plan length filter in weeks.';
            };
            readonly cursor: {
                readonly kind: 'string';
                readonly description: 'Continues to the next page. Omit for the first query; use the previous result for subsequent pages.';
            };
        };
        readonly required: readonly [];
        readonly exports: false;
    };
    readonly queryTrainingPlanDetails: {
        readonly description: 'View the plan summary, all training phases, and workouts within selected dates.';
        readonly properties: {
            readonly planId: {
                readonly kind: 'string';
                readonly description: 'Plan identifier from the plan list or creation result; pass it as a string.';
            };
            readonly startDay: {
                readonly kind: 'string';
                readonly description: 'Window start date in yyyyMMdd format.';
            };
            readonly endDay: {
                readonly kind: 'string';
                readonly description: 'Window end date in yyyyMMdd format; the window is limited to 28 days.';
            };
        };
        readonly required: readonly ['planId'];
        readonly exports: false;
    };
    readonly queryWorkoutLibrary: {
        readonly description: 'Find workouts saved in the workout library.';
        readonly properties: {
            readonly sportType: {
                readonly kind: 'integer';
                readonly description: 'Workout sport code: 1=running, 2=cycling, 3=swimming, 4=strength, 5=trail running.';
            };
            readonly courseType: {
                readonly kind: 'string';
                readonly description: 'Source filter: official, custom, or mcp.';
            };
        };
        readonly required: readonly [];
        readonly exports: false;
    };
    readonly queryWorkoutDetails: {
        readonly description: 'View the content of a workout in the library.';
        readonly properties: {
            readonly workoutId: {
                readonly kind: 'string';
                readonly description: 'Workout identifier from the library or creation result; pass it as a string.';
            };
        };
        readonly required: readonly ['workoutId'];
        readonly exports: false;
    };
    readonly queryScheduledWorkoutDetails: {
        readonly description: 'Read one standalone workout already scheduled on a date.';
        readonly properties: {
            readonly date: {
                readonly kind: 'string';
                readonly description: 'Workout date located in the calendar, in yyyyMMdd format.';
            };
            readonly idInPlan: {
                readonly kind: 'string';
                readonly description: 'Identifier for the workout on that date, obtained from the calendar or scheduling result; pass it as a string, not a library workout identifier.';
            };
        };
        readonly required: readonly ['date', 'idInPlan'];
        readonly exports: false;
    };
    readonly queryUserInfo: {
        readonly description: 'Query the currently authorized account’s profile.';
        readonly properties: {};
        readonly required: readonly [];
        readonly exports: false;
    };
    readonly queryDevices: {
        readonly description: 'View COROS devices bound to the currently authorized account.';
        readonly properties: {};
        readonly required: readonly [];
        readonly exports: false;
    };
};
export interface CorosReadArguments {
    /** Find activities by date, sport, distance, duration, average pace, and location for detail queries, segment analysis, or FIT downloads. */
    readonly querySportRecords: {
        /** Start date in yyyyMMdd format; pass "" to use six days before the end date. */
        readonly startDate: string;
        /** End date in yyyyMMdd format; pass "" to use today in the COROS account timezone. */
        readonly endDate: string;
        /** List of activity sport codes; pass [65535] to include all sports. */
        readonly sportTypeCodes: readonly number[];
        /** Minimum distance in km; pass 0 to disable this filter. */
        readonly minDistanceKm: number;
        /** Maximum distance in km; pass 0 to disable this filter. */
        readonly maxDistanceKm: number;
        /** Minimum duration in minutes; pass 0 to disable this filter. */
        readonly minDurationMinutes: number;
        /** Maximum duration in minutes; pass 0 to disable this filter. */
        readonly maxDurationMinutes: number;
        /** Maximum average pace, such as 5:30 for 5 minutes 30 seconds/km; pass "" to disable this filter. */
        readonly maxAveragePace: string;
        /** Location keyword; pass "" to disable this filter. */
        readonly locationKeyword: string;
        /** Maximum records to return; use 20 when no count is specified. */
        readonly limit: number;
    };
    /** View detailed data for one completed activity. */
    readonly getActivityDetail: {
        /** Activity identifier obtained from the activity list. */
        readonly labelId: string;
        /** Sport code for that activity; use the value returned with the activity. */
        readonly sportType: number;
    };
    /** Summarize the main metrics of one activity in English, with a conclusion, key findings, and a recommendation. */
    readonly analyzeActivityDetail: {
        /** Activity identifier obtained from the activity list. */
        readonly labelId: string;
        /** Sport code for that activity; use the value returned with the activity. */
        readonly sportType: number;
        /** Summary focus: pace/speed keywords or heart rate/hr keywords, case-insensitive. Pass "" when no focus is specified. */
        readonly focus: string;
    };
    /** Query the recorded laps or segments of an activity. */
    readonly queryActivityLapData: {
        /** Activity identifier obtained from the activity list. */
        readonly labelId: string;
        /** Sport code for that activity; use the value returned with the activity. */
        readonly sportType: number;
    };
    /** Query data for a selected time window within one activity, such as the last five minutes. */
    readonly queryCustomActivityLapData: {
        /** Activity identifier obtained from the activity list. */
        readonly labelId: string;
        /** Sport code for that activity; use the value returned with the activity. */
        readonly sportType: number;
        /** Start of the selected window as a Unix timestamp in seconds. */
        readonly startTimestamp: number;
        /** End of the selected window as a Unix timestamp in seconds. */
        readonly endTimestamp: number;
    };
    /** Download FIT files for one or more activities for analysis in clients that can receive and parse files. */
    readonly downloadActivityFitFiles: {
        /** Activity identifier for a single-activity query. */
        readonly labelId?: string;
        /** Activity sport code; required when labelId is supplied. */
        readonly sportType?: number;
        /** Start date in yyyyMMdd format for a date-range query; defaults to today in the COROS account timezone. */
        readonly startDate?: string;
        /** End date in yyyyMMdd format; defaults to startDate. */
        readonly endDate?: string;
        /** Maximum files per call; defaults to 5, with a maximum of 10. */
        readonly limit?: number;
    };
    /** Get original FIT file download links when the client cannot receive FIT files directly. */
    readonly queryActivityFitFileDownloadUrls: {
        /** Activity identifier for a single-activity query. */
        readonly labelId?: string;
        /** Activity sport code; required when labelId is supplied. */
        readonly sportType?: number;
        /** Start date in yyyyMMdd format for a date-range query; defaults to today in the COROS account timezone. */
        readonly startDate?: string;
        /** End date in yyyyMMdd format; defaults to startDate. */
        readonly endDate?: string;
        /** Maximum files per call; defaults to 5, with a maximum of 10. */
        readonly limit?: number;
    };
    /** Query overall daily health data for recent days. */
    readonly queryDailyHealthData: {
        /** Number of recent days to query; defaults to 7. */
        readonly days?: number;
    };
    /** Query sleep scores, main sleep, and naps. */
    readonly querySleepOverview: {
        /** Start date in yyyyMMdd format; when only endDate is supplied, query that date. */
        readonly startDate?: string;
        /** End date in yyyyMMdd format; defaults to startDate. If both dates are omitted, use days. */
        readonly endDate?: string;
        /** Number of recent days to query; defaults to 7. */
        readonly days?: number;
    };
    /** View heart rate variability (HRV) during sleep and its COROS assessment. */
    readonly querySleepHrv: {
        /** Start date in yyyyMMdd format. Pass "" to query only endDate; pass "" for both dates to query recent days. */
        readonly startDate: string;
        /** End date in yyyyMMdd format. Pass "" to use startDate; if both dates are empty, use days. */
        readonly endDate: string;
        /** Number of recent days, up to 7; use 7 when no count is specified. Still required, but ignored when dates are specified. */
        readonly days: number;
    };
    /** Query daily average heart rate and trends. */
    readonly queryAvgHeartRate: {
        /** Start date in yyyyMMdd format; when only endDate is supplied, query that date. */
        readonly startDate?: string;
        /** End date in yyyyMMdd format; defaults to startDate. If both dates are omitted, use days. */
        readonly endDate?: string;
        /** Number of recent days to query; defaults to 7. */
        readonly days?: number;
    };
    /** Query resting heart rate for recent days. */
    readonly queryRestingHeartRate: {
        /** Number of recent days to query; defaults to 7. */
        readonly days?: number;
    };
    /** Query daily average stress trends. */
    readonly queryStressLevel: {
        /** Number of recent days to query; defaults to 7. */
        readonly days?: number;
    };
    /** Find the latest available complete wellness check. */
    readonly queryHealthCheckTimeSeries: {
        /** Start date in yyyyMMdd format. Pass "" to query only endDate; pass "" for both dates to query recent days. */
        readonly startDate: string;
        /** End date in yyyyMMdd format. Pass "" to use startDate; if both dates are empty, use days. */
        readonly endDate: string;
        /** Number of recent days, up to 7; use 7 when no count is specified. Still required, but ignored when dates are specified. */
        readonly days: number;
    };
    /** View stress changes over time for the selected dates. */
    readonly queryStressTimeSeries: {
        /** Start date in yyyyMMdd format. Pass "" to query only endDate; pass "" for both dates to query recent days. */
        readonly startDate: string;
        /** End date in yyyyMMdd format. Pass "" to use startDate; if both dates are empty, use days. */
        readonly endDate: string;
        /** Number of recent days, up to 7; use 1 when no count is specified. Still required, but ignored when dates are specified. */
        readonly days: number;
    };
    /** Query the current recovery level. */
    readonly queryRecoveryStatus: {};
    /** Query menstrual status, phases, cycle ranges, and notes. */
    readonly queryMenstruationCycles: {
        /** Start date as an integer in yyyyMMdd format; omitted or 0 uses 30 days before today. Dates use the COROS account timezone. */
        readonly startDay?: number;
        /** End date as an integer in yyyyMMdd format; omitted or 0 uses 365 days after today. Dates use the COROS account timezone. */
        readonly endDay?: number;
    };
    /** View current fitness and running ability assessments. */
    readonly queryFitnessAssessmentOverview: {};
    /** Review whether recent training load is appropriate. */
    readonly queryTrainingLoadAssessment: {
        /** Number of recent days to query; defaults to 7. */
        readonly days?: number;
    };
    /** Query workouts scheduled for a day, the current week, or a date range. */
    readonly queryTrainingSchedule: {
        /** Start date in yyyyMMdd format. Omitting both dates queries the current Monday–Sunday week. */
        readonly startDate?: string;
        /** End date in yyyyMMdd format. With only startDate, query that day; with only endDate, start from today. Reversed endpoints are swapped. */
        readonly endDate?: string;
    };
    /** Find existing training plans by execution status, source, and length. */
    readonly queryTrainingPlanLibrary: {
        /** 0=not started, 1=in progress, 2=completed; defaults to [1]. Use [0,1,2] for all statuses. An empty array is not allowed. */
        readonly statusList?: readonly number[];
        /** Source filter: official, custom, or mcp. */
        readonly planType?: string;
        /** Plan length filter in weeks. */
        readonly weeks?: number;
        /** Continues to the next page. Omit for the first query; use the previous result for subsequent pages. */
        readonly cursor?: string;
    };
    /** View the plan summary, all training phases, and workouts within selected dates. */
    readonly queryTrainingPlanDetails: {
        /** Plan identifier from the plan list or creation result; pass it as a string. */
        readonly planId: string;
        /** Window start date in yyyyMMdd format. */
        readonly startDay?: string;
        /** Window end date in yyyyMMdd format; the window is limited to 28 days. */
        readonly endDay?: string;
    };
    /** Find workouts saved in the workout library. */
    readonly queryWorkoutLibrary: {
        /** Workout sport code: 1=running, 2=cycling, 3=swimming, 4=strength, 5=trail running. */
        readonly sportType?: number;
        /** Source filter: official, custom, or mcp. */
        readonly courseType?: string;
    };
    /** View the content of a workout in the library. */
    readonly queryWorkoutDetails: {
        /** Workout identifier from the library or creation result; pass it as a string. */
        readonly workoutId: string;
    };
    /** Read one standalone workout already scheduled on a date. */
    readonly queryScheduledWorkoutDetails: {
        /** Workout date located in the calendar, in yyyyMMdd format. */
        readonly date: string;
        /** Identifier for the workout on that date, obtained from the calendar or scheduling result; pass it as a string, not a library workout identifier. */
        readonly idInPlan: string;
    };
    /** Query the currently authorized account’s profile. */
    readonly queryUserInfo: {};
    /** View COROS devices bound to the currently authorized account. */
    readonly queryDevices: {};
}
export type CorosReadTool = keyof CorosReadArguments;
/** Native MCP results may contain prose rather than numeric records. Structured extensions remain unknown; never parse human-readable tables into fabricated health schemas. */
export interface CorosToolResult {
    readonly [field: string]: unknown;
    readonly content: readonly ({
        readonly type: 'text';
        readonly text: string;
        readonly [field: string]: unknown;
    } | {
        readonly type: 'image' | 'audio';
        readonly data: string;
        readonly mimeType: string;
        readonly [field: string]: unknown;
    } | {
        readonly type: 'resource' | 'resource_link';
        readonly [field: string]: unknown;
    })[];
    readonly structuredContent?: Readonly<Record<string, unknown>>;
    readonly isError?: boolean;
}
export interface CorosToolPage {
    readonly tools: readonly {
        readonly name: string;
        readonly description?: string;
        readonly inputSchema: Readonly<Record<string, unknown>>;
        readonly outputSchema?: Readonly<Record<string, unknown>>;
        readonly annotations?: Readonly<Record<string, unknown>>;
    }[];
    readonly nextCursor?: string;
}
