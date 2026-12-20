/** Read/export-only official COROS MCP tool catalog audited 2026-10-22. */
export const corosReadTools = {
  querySportRecords: {
    description:
      'Find activities by date, sport, distance, duration, average pace, and location for detail queries, segment analysis, or FIT downloads.',
    properties: {
      startDate: {
        kind: 'string',
        description: 'Start date in yyyyMMdd format; pass "" to use six days before the end date.',
      },
      endDate: {
        kind: 'string',
        description: 'End date in yyyyMMdd format; pass "" to use today in the COROS account timezone.',
      },
      sportTypeCodes: {
        kind: 'integer[]',
        description: 'List of activity sport codes; pass [65535] to include all sports.',
      },
      minDistanceKm: {
        kind: 'number',
        description: 'Minimum distance in km; pass 0 to disable this filter.',
      },
      maxDistanceKm: {
        kind: 'number',
        description: 'Maximum distance in km; pass 0 to disable this filter.',
      },
      minDurationMinutes: {
        kind: 'integer',
        description: 'Minimum duration in minutes; pass 0 to disable this filter.',
      },
      maxDurationMinutes: {
        kind: 'integer',
        description: 'Maximum duration in minutes; pass 0 to disable this filter.',
      },
      maxAveragePace: {
        kind: 'string',
        description:
          'Maximum average pace, such as 5:30 for 5 minutes 30 seconds/km; pass "" to disable this filter.',
      },
      locationKeyword: {
        kind: 'string',
        description: 'Location keyword; pass "" to disable this filter.',
      },
      limit: {
        kind: 'integer',
        description: 'Maximum records to return; use 20 when no count is specified.',
      },
    },
    required: [
      'startDate',
      'endDate',
      'sportTypeCodes',
      'minDistanceKm',
      'maxDistanceKm',
      'minDurationMinutes',
      'maxDurationMinutes',
      'maxAveragePace',
      'locationKeyword',
      'limit',
    ],
    exports: false,
  },
  getActivityDetail: {
    description: 'View detailed data for one completed activity.',
    properties: {
      labelId: {
        kind: 'string',
        description: 'Activity identifier obtained from the activity list.',
      },
      sportType: {
        kind: 'integer',
        description: 'Sport code for that activity; use the value returned with the activity.',
      },
    },
    required: ['labelId', 'sportType'],
    exports: false,
  },
  analyzeActivityDetail: {
    description:
      'Summarize the main metrics of one activity in English, with a conclusion, key findings, and a recommendation.',
    properties: {
      labelId: {
        kind: 'string',
        description: 'Activity identifier obtained from the activity list.',
      },
      sportType: {
        kind: 'integer',
        description: 'Sport code for that activity; use the value returned with the activity.',
      },
      focus: {
        kind: 'string',
        description:
          'Summary focus: pace/speed keywords or heart rate/hr keywords, case-insensitive. Pass "" when no focus is specified.',
      },
    },
    required: ['labelId', 'sportType', 'focus'],
    exports: false,
  },
  queryActivityLapData: {
    description: 'Query the recorded laps or segments of an activity.',
    properties: {
      labelId: {
        kind: 'string',
        description: 'Activity identifier obtained from the activity list.',
      },
      sportType: {
        kind: 'integer',
        description: 'Sport code for that activity; use the value returned with the activity.',
      },
    },
    required: ['labelId', 'sportType'],
    exports: false,
  },
  queryCustomActivityLapData: {
    description: 'Query data for a selected time window within one activity, such as the last five minutes.',
    properties: {
      labelId: {
        kind: 'string',
        description: 'Activity identifier obtained from the activity list.',
      },
      sportType: {
        kind: 'integer',
        description: 'Sport code for that activity; use the value returned with the activity.',
      },
      startTimestamp: {
        kind: 'integer',
        description: 'Start of the selected window as a Unix timestamp in seconds.',
      },
      endTimestamp: {
        kind: 'integer',
        description: 'End of the selected window as a Unix timestamp in seconds.',
      },
    },
    required: ['labelId', 'sportType', 'startTimestamp', 'endTimestamp'],
    exports: false,
  },
  downloadActivityFitFiles: {
    description:
      'Download FIT files for one or more activities for analysis in clients that can receive and parse files.',
    properties: {
      labelId: {
        kind: 'string',
        description: 'Activity identifier for a single-activity query.',
      },
      sportType: {
        kind: 'integer',
        description: 'Activity sport code; required when labelId is supplied.',
      },
      startDate: {
        kind: 'string',
        description:
          'Start date in yyyyMMdd format for a date-range query; defaults to today in the COROS account timezone.',
      },
      endDate: {
        kind: 'string',
        description: 'End date in yyyyMMdd format; defaults to startDate.',
      },
      limit: {
        kind: 'integer',
        description: 'Maximum files per call; defaults to 5, with a maximum of 10.',
      },
    },
    required: [],
    exports: true,
  },
  queryActivityFitFileDownloadUrls: {
    description: 'Get original FIT file download links when the client cannot receive FIT files directly.',
    properties: {
      labelId: {
        kind: 'string',
        description: 'Activity identifier for a single-activity query.',
      },
      sportType: {
        kind: 'integer',
        description: 'Activity sport code; required when labelId is supplied.',
      },
      startDate: {
        kind: 'string',
        description:
          'Start date in yyyyMMdd format for a date-range query; defaults to today in the COROS account timezone.',
      },
      endDate: {
        kind: 'string',
        description: 'End date in yyyyMMdd format; defaults to startDate.',
      },
      limit: {
        kind: 'integer',
        description: 'Maximum files per call; defaults to 5, with a maximum of 10.',
      },
    },
    required: [],
    exports: true,
  },
  queryDailyHealthData: {
    description: 'Query overall daily health data for recent days.',
    properties: {
      days: {
        kind: 'integer',
        description: 'Number of recent days to query; defaults to 7.',
      },
    },
    required: [],
    exports: false,
  },
  querySleepOverview: {
    description: 'Query sleep scores, main sleep, and naps.',
    properties: {
      startDate: {
        kind: 'string',
        description: 'Start date in yyyyMMdd format; when only endDate is supplied, query that date.',
      },
      endDate: {
        kind: 'string',
        description:
          'End date in yyyyMMdd format; defaults to startDate. If both dates are omitted, use days.',
      },
      days: {
        kind: 'integer',
        description: 'Number of recent days to query; defaults to 7.',
      },
    },
    required: [],
    exports: false,
  },
  querySleepHrv: {
    description: 'View heart rate variability (HRV) during sleep and its COROS assessment.',
    properties: {
      startDate: {
        kind: 'string',
        description:
          'Start date in yyyyMMdd format. Pass "" to query only endDate; pass "" for both dates to query recent days.',
      },
      endDate: {
        kind: 'string',
        description:
          'End date in yyyyMMdd format. Pass "" to use startDate; if both dates are empty, use days.',
      },
      days: {
        kind: 'integer',
        description:
          'Number of recent days, up to 7; use 7 when no count is specified. Still required, but ignored when dates are specified.',
      },
    },
    required: ['startDate', 'endDate', 'days'],
    exports: false,
  },
  queryAvgHeartRate: {
    description: 'Query daily average heart rate and trends.',
    properties: {
      startDate: {
        kind: 'string',
        description: 'Start date in yyyyMMdd format; when only endDate is supplied, query that date.',
      },
      endDate: {
        kind: 'string',
        description:
          'End date in yyyyMMdd format; defaults to startDate. If both dates are omitted, use days.',
      },
      days: {
        kind: 'integer',
        description: 'Number of recent days to query; defaults to 7.',
      },
    },
    required: [],
    exports: false,
  },
  queryRestingHeartRate: {
    description: 'Query resting heart rate for recent days.',
    properties: {
      days: {
        kind: 'integer',
        description: 'Number of recent days to query; defaults to 7.',
      },
    },
    required: [],
    exports: false,
  },
  queryStressLevel: {
    description: 'Query daily average stress trends.',
    properties: {
      days: {
        kind: 'integer',
        description: 'Number of recent days to query; defaults to 7.',
      },
    },
    required: [],
    exports: false,
  },
  queryHealthCheckTimeSeries: {
    description: 'Find the latest available complete wellness check.',
    properties: {
      startDate: {
        kind: 'string',
        description:
          'Start date in yyyyMMdd format. Pass "" to query only endDate; pass "" for both dates to query recent days.',
      },
      endDate: {
        kind: 'string',
        description:
          'End date in yyyyMMdd format. Pass "" to use startDate; if both dates are empty, use days.',
      },
      days: {
        kind: 'integer',
        description:
          'Number of recent days, up to 7; use 7 when no count is specified. Still required, but ignored when dates are specified.',
      },
    },
    required: ['startDate', 'endDate', 'days'],
    exports: false,
  },
  queryStressTimeSeries: {
    description: 'View stress changes over time for the selected dates.',
    properties: {
      startDate: {
        kind: 'string',
        description:
          'Start date in yyyyMMdd format. Pass "" to query only endDate; pass "" for both dates to query recent days.',
      },
      endDate: {
        kind: 'string',
        description:
          'End date in yyyyMMdd format. Pass "" to use startDate; if both dates are empty, use days.',
      },
      days: {
        kind: 'integer',
        description:
          'Number of recent days, up to 7; use 1 when no count is specified. Still required, but ignored when dates are specified.',
      },
    },
    required: ['startDate', 'endDate', 'days'],
    exports: false,
  },
  queryRecoveryStatus: {
    description: 'Query the current recovery level.',
    properties: {},
    required: [],
    exports: false,
  },
  queryMenstruationCycles: {
    description: 'Query menstrual status, phases, cycle ranges, and notes.',
    properties: {
      startDay: {
        kind: 'integer',
        description:
          'Start date as an integer in yyyyMMdd format; omitted or 0 uses 30 days before today. Dates use the COROS account timezone.',
      },
      endDay: {
        kind: 'integer',
        description:
          'End date as an integer in yyyyMMdd format; omitted or 0 uses 365 days after today. Dates use the COROS account timezone.',
      },
    },
    required: [],
    exports: false,
  },
  queryFitnessAssessmentOverview: {
    description: 'View current fitness and running ability assessments.',
    properties: {},
    required: [],
    exports: false,
  },
  queryTrainingLoadAssessment: {
    description: 'Review whether recent training load is appropriate.',
    properties: {
      days: {
        kind: 'integer',
        description: 'Number of recent days to query; defaults to 7.',
      },
    },
    required: [],
    exports: false,
  },
  queryTrainingSchedule: {
    description: 'Query workouts scheduled for a day, the current week, or a date range.',
    properties: {
      startDate: {
        kind: 'string',
        description:
          'Start date in yyyyMMdd format. Omitting both dates queries the current Monday–Sunday week.',
      },
      endDate: {
        kind: 'string',
        description:
          'End date in yyyyMMdd format. With only startDate, query that day; with only endDate, start from today. Reversed endpoints are swapped.',
      },
    },
    required: [],
    exports: false,
  },
  queryTrainingPlanLibrary: {
    description: 'Find existing training plans by execution status, source, and length.',
    properties: {
      statusList: {
        kind: 'integer[]',
        description:
          '0=not started, 1=in progress, 2=completed; defaults to [1]. Use [0,1,2] for all statuses. An empty array is not allowed.',
      },
      planType: {
        kind: 'string',
        description: 'Source filter: official, custom, or mcp.',
      },
      weeks: {
        kind: 'integer',
        description: 'Plan length filter in weeks.',
      },
      cursor: {
        kind: 'string',
        description:
          'Continues to the next page. Omit for the first query; use the previous result for subsequent pages.',
      },
    },
    required: [],
    exports: false,
  },
  queryTrainingPlanDetails: {
    description: 'View the plan summary, all training phases, and workouts within selected dates.',
    properties: {
      planId: {
        kind: 'string',
        description: 'Plan identifier from the plan list or creation result; pass it as a string.',
      },
      startDay: {
        kind: 'string',
        description: 'Window start date in yyyyMMdd format.',
      },
      endDay: {
        kind: 'string',
        description: 'Window end date in yyyyMMdd format; the window is limited to 28 days.',
      },
    },
    required: ['planId'],
    exports: false,
  },
  queryWorkoutLibrary: {
    description: 'Find workouts saved in the workout library.',
    properties: {
      sportType: {
        kind: 'integer',
        description: 'Workout sport code: 1=running, 2=cycling, 3=swimming, 4=strength, 5=trail running.',
      },
      courseType: {
        kind: 'string',
        description: 'Source filter: official, custom, or mcp.',
      },
    },
    required: [],
    exports: false,
  },
  queryWorkoutDetails: {
    description: 'View the content of a workout in the library.',
    properties: {
      workoutId: {
        kind: 'string',
        description: 'Workout identifier from the library or creation result; pass it as a string.',
      },
    },
    required: ['workoutId'],
    exports: false,
  },
  queryScheduledWorkoutDetails: {
    description: 'Read one standalone workout already scheduled on a date.',
    properties: {
      date: {
        kind: 'string',
        description: 'Workout date located in the calendar, in yyyyMMdd format.',
      },
      idInPlan: {
        kind: 'string',
        description:
          'Identifier for the workout on that date, obtained from the calendar or scheduling result; pass it as a string, not a library workout identifier.',
      },
    },
    required: ['date', 'idInPlan'],
    exports: false,
  },
  queryUserInfo: {
    description: 'Query the currently authorized account’s profile.',
    properties: {},
    required: [],
    exports: false,
  },
  queryDevices: {
    description: 'View COROS devices bound to the currently authorized account.',
    properties: {},
    required: [],
    exports: false,
  },
} as const;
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
  readonly content: readonly (
    | { readonly type: 'text'; readonly text: string; readonly [field: string]: unknown }
    | {
        readonly type: 'image' | 'audio';
        readonly data: string;
        readonly mimeType: string;
        readonly [field: string]: unknown;
      }
    | { readonly type: 'resource' | 'resource_link'; readonly [field: string]: unknown }
  )[];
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
