/** Portable synthetic bridge proof. Never opens a phone store or a physical ring. */
export async function proveRingConn(importRing, importApi) {
  const { ringConnDevice } = await importRing(),
    { createHealthApi } = await importApi();
  let reads = 0,
    prompts = 0;
  const originAppIds = ["observed.publisher"],
    provider = "health-connect";
  const permissions = async (q) => ({
    provider,
    readAccess: Object.fromEntries(q.metrics.map((m) => [m, "granted"])),
  });
  const bridge = {
    availability: async () => ({
      provider,
      platform: "android",
      availability: "available",
      metrics: ["skinTemperature", "sleep"],
      originFiltering: {
        version: 1,
        appIds: true,
        history: true,
        changes: true,
      },
    }),
    readAccess: permissions,
    requestReadAccess: async (q) => {
      prompts++;
      return permissions(q);
    },
    cancel: async () => {},
    readHistory: async (q) => {
      reads++;
      return {
        provider,
        originAppIds: q.originAppIds,
        changes: [
          {
            type: "upsert",
            record: {
              id: "native-skin",
              metric: "skinTemperature",
              nativeType: "SkinTemperatureRecord",
              kind: "skin-temperature",
              unit: "degC",
              startTimeMs: 1000,
              endTimeMs: 2000,
              measurementLocation: 1,
              origin: { appId: originAppIds[0] },
              deltas: [
                { timeMs: 1100, deltaCelsius: -0.5 },
                { timeMs: 1100, deltaCelsius: 0.25 },
              ],
            },
          },
        ],
        hasMore: false,
      };
    },
    beginChanges: async (q) => ({
      provider,
      originAppIds: q.originAppIds,
      token: "scoped",
    }),
    readChanges: async (q) => ({
      provider,
      originAppIds: q.originAppIds,
      changes: [{ type: "delete", id: "native-skin" }],
      nextToken: "next",
      hasMore: false,
    }),
  };
  const def = ringConnDevice({
      provider,
      bridge,
      targetUserId: "owner",
      deviceId: "phone-store",
      connectionId: "sync",
      originAppIds,
    }),
    d = createHealthApi({ ring: def }).device("ring");
  const check = (v, message) => {
    if (!v) throw Error(message);
  };
  try {
    check(reads === 0 && prompts === 0, "inert");
    await d.start({ metrics: ["skinTemperature"] });
    check(
      (await d.getProfile()).data.profile.deviceIdentity === "publisher-only",
      "profile",
    );
    const r = await d.getTemperature({ fromTimeMs: 0, toTimeMs: 3000 });
    check(r.status === "ok", "getter");
    const p = r.raw,
      record = p.changes[0].record;
    check(
      record.deltasCelsius instanceof Float64Array &&
        record.deltasCelsius[0] === -0.5 &&
        record.timestampsMs[0] === record.timestampsMs[1],
      "deltas",
    );
    check(
      !("baselineCelsius" in record) && !("value" in record),
      "no invented temperature",
    );
    check(
      p === r.data.temperature &&
        record.origin.appId === originAppIds[0] &&
        record.source.deviceId === "phone-store",
      "raw scope",
    );
    const cursor = await d.api.beginChanges("skinTemperature"),
      page = await d.api.changesPage({ metric: "skinTemperature", cursor });
    check(
      page.changes[0].type === "delete" &&
        page.nextCursor.originAppIds[0] === originAppIds[0],
      "native changes",
    );
    await d.disconnect();
    check(d.api.closed && reads === 1 && prompts === 0, "cleanup");
    return {
      commonSkinProfile: true,
      ownedTypedDeltas: true,
      noInventedBaseline: true,
      publisherScope: true,
      scopedChanges: true,
      inertSetup: true,
      cleanClose: true,
      physicalRing: false,
      nativePhoneStore: false,
    };
  } finally {
    await d.disconnect();
  }
}
