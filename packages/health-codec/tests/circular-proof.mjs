/** Portable synthetic source proof,not a physical ring/native-phone-store acceptance test. */
export async function proveCircular(importCircular, importApi) {
  const { circularDevice } = await importCircular(),
    { createHealthApi } = await importApi(),
    provider = "health-connect",
    originAppIds = ["observed.circular.publisher"];
  let reads = 0,
    prompts = 0;
  const record = (metric) => {
    const b = {
      id: "native",
      metric,
      startTimeMs: 1000,
      endTimeMs: 2000,
      origin: { appId: originAppIds[0] },
      nativeType: "SyntheticSdkRecord",
    };
    if (metric === "skinTemperature")
      return {
        ...b,
        kind: "skin-temperature",
        unit: "degC",
        measurementLocation: 1,
        deltas: [{ timeMs: 1100, deltaCelsius: -0.5 }],
      };
    if (metric === "exercise")
      return {
        ...b,
        kind: "exercise",
        activityType: 55,
        laps: [],
        segments: [],
        routeState: "absent",
      };
    return { ...b, kind: "quantity", unit: "ms", value: 31.25 };
  };
  const access = async (q) => ({
    provider,
    readAccess: Object.fromEntries(q.metrics.map((m) => [m, "granted"])),
  });
  const bridge = {
    availability: async () => ({
      provider,
      platform: "android",
      availability: "available",
      metrics: [
        "sleep",
        "heartRate",
        "hrvRmssd",
        "exercise",
        "skinTemperature",
      ],
      originFiltering: {
        version: 1,
        appIds: true,
        history: true,
        changes: true,
      },
    }),
    readAccess: access,
    requestReadAccess: async (q) => {
      prompts++;
      return access(q);
    },
    cancel: async () => {},
    readHistory: async (q) => {
      reads++;
      return {
        provider,
        originAppIds: q.originAppIds,
        changes: [{ type: "upsert", record: record(q.metric) }],
        hasMore: false,
      };
    },
    beginChanges: async (q) => ({
      provider,
      originAppIds: q.originAppIds,
      token: "native-cursor",
    }),
    readChanges: async (q) => ({
      provider,
      originAppIds: q.originAppIds,
      changes: [{ type: "delete", id: "native" }],
      nextToken: "next",
      hasMore: false,
    }),
  };
  const check = (v, m) => {
      if (!v) throw Error(m);
    },
    d = createHealthApi({
      r: circularDevice({
        provider,
        bridge,
        targetUserId: "owner",
        connectionId: "sync",
        deviceId: "phone-store",
        originAppIds,
        temperatureRecord: "skinTemperature",
      }),
    }).device("r");
  try {
    check(reads === 0, "inert");
    await d.start({ metrics: ["hrvRmssd", "exercise", "skinTemperature"] });
    check(
      (await d.getProfile()).data.profile.hrvRecord === "hrvRmssd",
      "profile",
    );
    const h = await d.getHrv({ fromTimeMs: 0, toTimeMs: 3000 });
    check(
      h.status === "ok" &&
        h.raw.metric === "hrvRmssd" &&
        h.raw.changes[0].record.value === 31.25,
      "native HRV",
    );
    const t = await d.getTemperature({ fromTimeMs: 0, toTimeMs: 3000 });
    check(
      t.status === "ok" &&
        t.raw.changes[0].record.deltasCelsius instanceof Float64Array &&
        t.raw.changes[0].record.deltasCelsius[0] === -0.5,
      "typed deltas",
    );
    check(
      !("baselineCelsius" in t.raw.changes[0].record) &&
        !("value" in t.raw.changes[0].record),
      "no invented baseline",
    );
    const a = await d.getActivity({ fromTimeMs: 0, toTimeMs: 3000 });
    check(
      a.status === "ok" &&
        a.raw.metric === "exercise" &&
        a.raw.changes[0].record.activityType === 55,
      "native session",
    );
    const c = await d.api.beginChanges("hrvRmssd"),
      p = await d.api.changesPage({ metric: "hrvRmssd", cursor: c });
    check(
      p.changes[0].type === "delete" &&
        p.nextCursor.originAppIds[0] === originAppIds[0],
      "scoped native changes",
    );
    await d.disconnect();
    check(reads === 3 && prompts === 0 && d.api.closed, "owned close");
    return {
      nativeHrvStatistic: true,
      explicitTypedSkin: true,
      nativeExercise: true,
      canonicalScopedChanges: true,
      noInventedBaseline: true,
      inertSetup: true,
      cleanClose: true,
      physicalRing: false,
      nativePhoneStore: false,
    };
  } finally {
    await d.disconnect();
  }
}
