import {
  supportedHealthMetrics,
  healthMetrics,
} from "../dist/local/health/index.js";
export function circularFixture(provider = "health-connect") {
  const calls = [],
    origin = "observed.circular.publisher";
  const record = (metric) => {
    const b = {
      id: "sdk-record",
      metric,
      nativeType:
        healthMetrics[metric][
          provider === "healthkit" ? "healthkit" : "healthConnect"
        ],
      origin: { appId: origin, sourceVersion: "observed-version" },
      startTimeMs: 1000,
      endTimeMs: 2000,
      startZoneOffsetSeconds: -3600,
    };
    if (metric === "sleep")
      return {
        ...b,
        kind: "sleep",
        stages: [
          { startTimeMs: 1100, endTimeMs: 1900, stage: "deep", nativeStage: 5 },
        ],
      };
    if (metric === "heartRate")
      return {
        ...b,
        kind: "series",
        unit: "bpm",
        timestampsMs: [1100, 1100],
        values: [61, 62],
      };
    if (metric === "skinTemperature")
      return {
        ...b,
        kind: "skin-temperature",
        unit: "degC",
        measurementLocation: 1,
        deltas: [
          { timeMs: 1100, deltaCelsius: -0.25 },
          { timeMs: 1100, deltaCelsius: 0.5 },
        ],
      };
    if (metric === "exercise")
      return {
        ...b,
        kind: "exercise",
        activityType: 55,
        laps: [{ startTimeMs: 1100, endTimeMs: 1900, lengthMeters: 0 }],
        segments: [
          {
            startTimeMs: 1100,
            endTimeMs: 1900,
            segmentType: 2,
            repetitions: 3,
          },
        ],
        routeState: provider === "healthkit" ? "not-requested" : "available",
        ...(provider === "healthkit"
          ? {
              events: [{ type: 4, startTimeMs: 1200, endTimeMs: 1300 }],
              durationSeconds: 1,
            }
          : {
              route: [
                {
                  timeMs: 1200,
                  latitude: 45,
                  longitude: 12,
                  altitudeMeters: 0,
                  horizontalAccuracyMeters: 1,
                },
              ],
            }),
      };
    return {
      ...b,
      kind: "quantity",
      unit: healthMetrics[metric].unit,
      value: metric.startsWith("hrv")
        ? 31.25
        : metric === "respiratoryRate"
          ? 14.5
          : metric.includes("Temperature")
            ? 35.125
            : 1,
    };
  };
  const access = async (q) => ({
    provider,
    readAccess: Object.fromEntries(
      q.metrics.map((m) => [
        m,
        provider === "healthkit" ? "unknown" : "granted",
      ]),
    ),
  });
  const bridge = {
    availability: async (q) => {
      calls.push(["availability", q]);
      return {
        provider,
        platform: provider === "healthkit" ? "ios" : "android",
        availability: "available",
        metrics: supportedHealthMetrics(provider),
        originFiltering: {
          version: 1,
          appIds: true,
          history: true,
          changes: true,
        },
      };
    },
    readAccess: async (q) => {
      calls.push(["access", q]);
      return access(q);
    },
    requestReadAccess: async (q) => {
      calls.push(["prompt", q]);
      return { ...(await access(q)), promptCompleted: true };
    },
    readHistory: async (q) => {
      calls.push(["history", q]);
      return {
        provider,
        originAppIds: q.originAppIds,
        changes: [{ type: "upsert", record: record(q.metric) }],
        nextToken: "scoped-next",
        hasMore: false,
      };
    },
    beginChanges: async (q) => ({
      provider,
      originAppIds: q.originAppIds,
      token: "changes",
    }),
    readChanges: async (q) => ({
      provider,
      originAppIds: q.originAppIds,
      changes: [{ type: "delete", id: "sdk-record" }],
      hasMore: false,
      nextToken: "changes-next",
    }),
    cancel: async (q) => {
      calls.push(["cancel", q]);
    },
  };
  return {
    calls,
    bridge,
    record,
    options: {
      provider,
      bridge,
      targetUserId: "owner",
      connectionId: "sync",
      deviceId: "phone-store",
      originAppIds: [origin],
    },
  };
}
