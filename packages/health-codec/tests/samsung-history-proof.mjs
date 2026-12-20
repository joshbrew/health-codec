/** Portable synthetic source proof. Not a Samsung device/native-phone acceptance test. */
export async function proveSamsungHistory(importSource, importApi) {
  const { samsungHealthDevice } = await importSource(),
    { createHealthApi } = await importApi(),
    provider = "health-connect",
    originAppIds = ["observed.samsung.publisher"];
  let reads = 0,
    prompts = 0;
  const access = async (q) => ({
    provider,
    readAccess: Object.fromEntries(q.metrics.map((m) => [m, "granted"])),
  });
  const bridge = {
    availability: async () => ({
      provider,
      platform: "android",
      availability: "available",
      metrics: ["sleep", "heartRate", "basalMetabolicRate", "bloodPressure"],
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
      const b = {
        id: "native",
        metric: q.metric,
        nativeType: "SyntheticSdkRecord",
        startTimeMs: 1000,
        endTimeMs: 2000,
        origin: { appId: originAppIds[0] },
      };
      return {
        provider,
        originAppIds: q.originAppIds,
        changes: [
          {
            type: "upsert",
            record:
              q.metric === "bloodPressure"
                ? {
                    ...b,
                    kind: "blood-pressure",
                    unit: "mmHg",
                    systolic: 120.5,
                    diastolic: 80.5,
                    bodyPosition: 1,
                  }
                : { ...b, kind: "quantity", unit: "W", value: 65.5 },
          },
        ],
        hasMore: false,
      };
    },
    beginChanges: async (q) => ({
      provider,
      originAppIds: q.originAppIds,
      token: "native",
    }),
    readChanges: async (q) => ({
      provider,
      originAppIds: q.originAppIds,
      changes: [{ type: "delete", id: "native" }],
      nextToken: "next",
      hasMore: false,
    }),
  };
  const check = (x, m) => {
      if (!x) throw Error(m);
    },
    d = createHealthApi({
      s: samsungHealthDevice({
        bridge,
        targetUserId: "owner",
        connectionId: "sync",
        deviceId: "phone-store",
        originAppIds,
      }),
    }).device("s");
  try {
    check(reads === 0 && prompts === 0, "inert");
    await d.start({ metrics: ["basalMetabolicRate", "bloodPressure"] });
    check(
      (await d.getProfile()).data.profile.directSamsungDataSdk === false,
      "separate SDK",
    );
    const a = await d.getActivity({
      fromTimeMs: 0,
      toTimeMs: 3000,
      record: "basalMetabolicRate",
    });
    check(
      a.status === "ok" &&
        a.raw.metric === "basalMetabolicRate" &&
        a.raw.changes[0].record.unit === "W" &&
        a.raw.changes[0].record.value === 65.5,
      "native BMR",
    );
    const p = await d.getBloodPressure({ fromTimeMs: 0, toTimeMs: 3000 });
    check(
      p.status === "ok" &&
        p.raw.changes[0].record.systolic === 120.5 &&
        p.raw.changes[0].record.diastolic === 80.5 &&
        p.raw.originAppIds[0] === originAppIds[0],
      "paired/source",
    );
    const c = await d.api.beginChanges("bloodPressure"),
      x = await d.api.changesPage({ metric: "bloodPressure", cursor: c });
    check(
      x.changes[0].type === "delete" && x.nextCursor.version === 2,
      "canonical changes",
    );
    await d.disconnect();
    check(reads === 2 && prompts === 0 && d.api.closed, "close");
    return {
      commonNativeHistory: true,
      pairedPressure: true,
      bmrRemainsWatts: true,
      publisherScope: true,
      canonicalChanges: true,
      inertSetup: true,
      cleanClose: true,
      directDataSdk: false,
      physicalSamsung: false,
      nativePhoneStore: false,
    };
  } finally {
    await d.disconnect();
  }
}
