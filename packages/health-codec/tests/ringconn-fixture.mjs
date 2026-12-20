import { supportedHealthMetrics } from "../dist/local/health/index.js";
export const ringConnFixture = (
  provider = "health-connect",
  overrides = {},
) => {
  const calls = [],
    origin = "selected.ring.publisher";
  const record = (metric) => {
    const base = {
      id: "native-1",
      metric,
      startTimeMs: 1000,
      endTimeMs: 2000,
      nativeType: "SyntheticStoreRecord",
      origin: {
        appId: origin,
        sourceVersion: "4.5.0",
        model: "unverified-native-value",
      },
      startZoneOffsetSeconds: 10800,
    };
    if (metric === "sleep")
      return {
        ...base,
        kind: "sleep",
        stages: [
          {
            startTimeMs: 1100,
            endTimeMs: 1500,
            stage: "light",
            nativeStage: 4,
          },
        ],
      };
    if (metric === "skinTemperature")
      return {
        ...base,
        kind: "skin-temperature",
        unit: "degC",
        measurementLocation: 1,
        baselineCelsius: 0,
        deltas: [
          { timeMs: 1100, deltaCelsius: -0.5 },
          { timeMs: 1100, deltaCelsius: 0 },
          { timeMs: 1900, deltaCelsius: 0.75 },
        ],
      };
    if (metric === "heartRate")
      return {
        ...base,
        kind: "series",
        unit: "bpm",
        timestampsMs: [1100, 1100],
        values: [60, 61],
      };
    return {
      ...base,
      kind: "quantity",
      unit: {
        restingHeartRate: "bpm",
        bodyMass: "kg",
        bloodOxygen: "%",
        activeEnergy: "kcal",
        height: "m",
        steps: "count",
        respiratoryRate: "breaths/min",
      }[metric],
      value: metric === "respiratoryRate" ? 14.5 : 1,
    };
  };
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
      return {
        provider,
        readAccess: Object.fromEntries(
          q.metrics.map((m) => [
            m,
            provider === "healthkit" ? "unknown" : "granted",
          ]),
        ),
      };
    },
    requestReadAccess: async (q) => {
      calls.push(["prompt", q]);
      return {
        provider,
        promptCompleted: true,
        readAccess: Object.fromEntries(
          q.metrics.map((m) => [
            m,
            provider === "healthkit" ? "unknown" : "granted",
          ]),
        ),
      };
    },
    readHistory: async (q) => {
      calls.push(["history", q]);
      return {
        provider,
        originAppIds: q.originAppIds,
        changes: [{ type: "upsert", record: record(q.metric) }],
        hasMore: false,
      };
    },
    beginChanges: async (q) => {
      calls.push(["begin", q]);
      return {
        provider,
        originAppIds: q.originAppIds,
        token: "native-changes",
      };
    },
    readChanges: async (q) => {
      calls.push(["changes", q]);
      return {
        provider,
        originAppIds: q.originAppIds,
        changes: [{ type: "delete", id: "native-1" }],
        hasMore: false,
        nextToken: "next",
      };
    },
    cancel: async (q) => {
      calls.push(["cancel", q]);
    },
    ...overrides,
  };
  return {
    bridge,
    calls,
    record,
    options: {
      provider,
      bridge,
      targetUserId: "owner",
      connectionId: "ring-history",
      deviceId: "phone-store",
      originAppIds: [origin],
    },
  };
};
