import test from "node:test";
import assert from "node:assert/strict";
import { createHmac, randomBytes } from "node:crypto";
import {
  createHuaweiClient,
  createHuaweiOAuth,
  createHuaweiProvider,
  createHuaweiSubscriptions,
  createHuaweiNotificationVerifier,
  assembleHuaweiWindows,
  huaweiNanoseconds,
  huaweiDataTypes,
} from "../dist/cloud/huawei.js";
import {
  CloudError,
  parseCloudJson,
  createCloudEngine,
} from "../dist/cloud/index.js";
import { createNodeCloudStore } from "../dist/cloud/node.js";
import { createHealthApi } from "../dist/api/index.js";
import { huaweiDevice } from "../dist/api/sources.js";
const from = Date.UTC(2026, 9, 23),
  to = from + 86400000,
  range = { fromMs: from, toMs: to },
  nano = { startTime: huaweiNanoseconds(from), endTime: huaweiNanoseconds(to) },
  prefix = "https://www.huawei.com/healthkit/",
  scope = prefix + "sleep.read",
  grants = ["openid", scope],
  error = (code) => (e) => e instanceof CloudError && e.code === code;
const opts = {
  accessToken: "synthetic-access",
  clientId: "test-app",
  appVersion: "and_wear_1",
};
function fixture(data = {}, extra = {}) {
  const calls = [];
  const request = async (q) => {
    calls.push(q);
    return {
      data: typeof data === "function" ? await data(q) : data,
      headers: extra.headers ?? {},
    };
  };
  return {
    calls,
    request,
    client: createHuaweiClient({ ...opts, request, ...extra }),
  };
}
const point = {
  dataTypeName: "com.huawei.continuous.sleep.fragment",
  startTime: nano.startTime,
  endTime: nano.endTime,
  value: [{ fieldName: "sleep_state", integerValue: 0 }],
  metadata: '{"future":null}',
};
const record = { ...point, id: "native-record", future: { score: 0 } };
const providerOpts = {
  clientId: opts.clientId,
  clientSecret: "synthetic-secret",
  redirectUri: "https://example.test/callback",
  scopes: [scope],
  appVersion: opts.appVersion,
  historyStartMs: from,
  feeds: [
    {
      kind: "health-records",
      metric: "sleep",
      dataType: "com.huawei.health.record.sleep",
      scopes: [scope],
    },
  ],
};
const credential = {
  kind: "oauth2",
  accessToken: opts.accessToken,
  refreshToken: "synthetic-refresh",
  scopes: grants,
  providerData: { v: 1, clientId: opts.clientId, subject: "subject-1" },
};
const ctx = (request, extra = {}) => ({
  request,
  nowMs: to,
  target: {
    id: "account",
    providerId: "huawei",
    ownerId: "owner",
    targetUserId: "participant",
    providerUserId: "subject-1",
    environment: "production",
  },
  credential,
  signal: new AbortController().signal,
  metric: "sleep",
  cursor: null,
  ...extra,
});
test("Huawei construction is inert; every read retains native response identity, headers and fixed host", async () => {
  const raw = { healthRecords: [record] },
    headers = { "x-health-app-privacy": "1" },
    f = fixture(raw, { headers });
  assert.equal(f.calls.length, 0);
  const r = await f.client.healthRecords.list({
    ...nano,
    dataType: "com.huawei.health.record.sleep",
  });
  assert.strictEqual(r.data, raw);
  assert.strictEqual(r.headers, headers);
  assert.equal(f.calls[0].numericMode, "lossless-integers");
  assert.equal(
    new URL(f.calls[0].url).origin,
    "https://health-api.cloud.huawei.com",
  );
  assert.equal(f.calls[0].headers["x-version"], opts.appVersion);
  assert.equal(f.calls[0].headers.authorization, "Bearer " + opts.accessToken);
});
test("collector list and IDs use native selectors and encode reserved path characters", async () => {
  const f = fixture((q) =>
    new URL(q.url).pathname.endsWith("/dataCollectors")
      ? { dataCollector: [], cursor: "AbC+/=" }
      : { collectorId: "a/b?c" },
  );
  await f.client.collectors.list({
    dataTypeName: "custom.source",
    cursor: "AbC+/=",
  });
  await f.client.collectors.get("a/b?c");
  assert.equal(new URL(f.calls[0].url).searchParams.get("cursor"), "AbC+/=");
  assert.ok(f.calls[1].url.endsWith("/a%2Fb%3Fc"));
});
test("collector datasets use exact nanosecond strings and native page limits", async () => {
  const f = fixture({
    dataCollectorId: "collector",
    startTime: nano.startTime,
    endTime: nano.endTime,
    samplePoints: [point],
  });
  await f.client.samples.get("collector", {
    ...nano,
    limit: 2000,
    cursor: "AbC+/=",
  });
  assert.ok(
    f.calls[0].url.includes("/" + nano.startTime + "-" + nano.endTime + "?"),
  );
  assert.equal(new URL(f.calls[0].url).searchParams.get("limit"), "2000");
});
test("collector history preserves native inserts, deletes and terminal cursor without inferring record IDs", async () => {
  const raw = {
      insertedSamplePoint: [point],
      deletedSamplePoint: [point],
      hasMoreData: false,
      cursor: "terminal",
    },
    f = fixture(raw);
  const r = await f.client.samples.history("collector", { limit: 1000 });
  assert.strictEqual(r.data, raw);
  assert.ok(f.calls[0].url.includes("/sampleSets/history?limit=1000"));
});
test("details, statistics, daily and latest use each documented shape and time unit", async () => {
  const f = fixture((q) =>
    q.url.includes("latestSamplePoint") ? { samplePoints: {} } : { group: [] },
  );
  await f.client.samples.details({
    ...range,
    polymerizeWith: [{ dataTypeName: "com.huawei.instantaneous.heart_rate" }],
  });
  await f.client.samples.statistics({
    ...range,
    polymerizeWith: [{ dataCollectorId: "collector" }],
    groupByTime: { groupPeriod: { timeZone: "+0800", unit: "day", value: 1 } },
  });
  await f.client.samples.daily({
    startDay: "20261023",
    endDay: "20261024",
    timeZone: "+0800",
    dataTypes: ["com.huawei.instantaneous.heart_rate"],
  });
  await f.client.samples.latest([
    "com.huawei.instantaneous.heart_rate",
    "com.huawei.heart_rate_variability",
  ]);
  assert.equal(JSON.parse(f.calls[0].body).startTime, from);
  assert.equal(
    JSON.parse(f.calls[1].body).groupByTime.groupPeriod.timeZone,
    "+0800",
  );
  assert.equal(JSON.parse(f.calls[2].body).startDay, "20261023");
  assert.equal(
    new URL(f.calls[3].url).searchParams.getAll("dataType").length,
    2,
  );
});
test("activity cursors omit the original window and preserve manually entered source selection", async () => {
  const f = fixture({
    activityRecord: [],
    deletedActivityRecord: [],
    hasMoreData: true,
    cursor: "next+",
  });
  await f.client.activities.list({
    ...range,
    sourceType: [1, 2],
    activityType: [1, 2],
    detailDataType: ["com.huawei.instantaneous.heart_rate"],
  });
  await f.client.activities.list({
    cursor: "next+",
    order: "endTimeDesc",
    activityType: [1],
  });
  const first = new URL(f.calls[0].url).searchParams,
    next = new URL(f.calls[1].url).searchParams;
  assert.deepEqual(first.getAll("sourceType"), ["1", "2"]);
  assert.equal(first.get("startTime"), String(from));
  assert.equal(next.has("startTime"), false);
  assert.equal(next.get("cursor"), "next+");
});
test("both native health record routes keep sub-data, exact times and collector pagination", async () => {
  const raw = {
      healthRecords: [{ ...record, subData: { x: { samplePoints: [point] } } }],
    },
    f = fixture(raw);
  await f.client.healthRecords.list({
    ...nano,
    dataType: "com.huawei.health.record.sleep",
    subDataType: ["com.huawei.continuous.sleep.fragment"],
  });
  await f.client.healthRecords.forCollector("collector", {
    ...nano,
    limit: 2000,
    cursor: "next",
  });
  assert.equal(
    new URL(f.calls[0].url).searchParams.get("startTime"),
    nano.startTime,
  );
  assert.equal(new URL(f.calls[1].url).searchParams.get("limit"), "2000");
  assert.strictEqual(
    (await f.client.healthRecords.list({ ...nano, dataType: "custom.record" }))
      .data,
    raw,
  );
});
test("all additional native read branches use explicit public endpoints without hidden data writes", async () => {
  const cases = [
    [
      "dailyActivity",
      (c) =>
        c.samples.dailyActivity({
          startDay: "20261023",
          endDay: "20261023",
          timeZone: "+0800",
        }),
      {
        dailyActivitySummary: [],
        startTime: from,
        endTime: to,
        timeZone: "+0800",
      },
      "/sampleSet:dailyActivitySummary",
    ],
    [
      "privacy",
      (c) => c.profile.privacy(),
      { opinion: 1 },
      "/profile/privacyRecords",
    ],
    [
      "scopes",
      (c) => c.profile.scopes("en-us"),
      { items: {} },
      "/consents/test-app",
    ],
    [
      "basic",
      (c) => c.profile.basic(),
      { gender: -1, age: 0 },
      "/user/basicInfos",
    ],
    [
      "goals",
      (c) => c.goals("900200006"),
      { sampleConfigs: [] },
      "/sampleConfigs",
    ],
    [
      "subscriptions",
      (c) => c.subscriptions.list(),
      { subscriptions: [] },
      "/subscriptions",
    ],
    [
      "achievements",
      (c) => c.subscriptions.achievements("id"),
      { achieveRecords: [] },
      "/subscriptions/id/achievedRecord",
    ],
    [
      "sync",
      (c) => c.sync.latest(),
      { messageResp: {} },
      "/cloudSyncMessages/receipts",
    ],
    [
      "latestPerformance",
      (c) => c.performance.latest("+0800"),
      { runningAbility: 20 },
      "/athleticPerformance/latest",
    ],
    [
      "performanceHistory",
      (c) =>
        c.performance.history({
          startDay: "20261023",
          endDay: "20261024",
          timeZone: "+0800",
          types: ["fitness"],
        }),
      { 20261023: { fitness: 0 } },
      "/athleticPerformance",
    ],
    [
      "trends",
      (c) =>
        c.trends.get({
          dataType: "com.huawei.continuous.steps.delta",
          timeZone: "+0800",
        }),
      { healthTrendReports: [] },
      "/healthTrends",
    ],
    [
      "scores",
      (c) =>
        c.reports.get({
          activityType: ["running", "cumulative"],
          timeZone: "+0800",
        }),
      { resultCode: 0, sportReports: [] },
      "/sportReports",
    ],
  ];
  for (const [name, call, raw, path] of cases) {
    const f = fixture(raw);
    assert.strictEqual((await call(f.client)).data, raw, name);
    assert.equal(new URL(f.calls[0].url).pathname, "/healthkit/v2" + path);
    assert.ok(["GET", "POST"].includes(f.calls[0].method));
    if (name === "sync")
      assert.equal(f.calls[0].headers["content-type"], "application/xml");
  }
});
test("unsafe numbers and malformed envelopes fail without returning partial data", async () => {
  await assert.rejects(
    fixture({
      healthRecords: [{ startTime: 1700000000000000000 }],
    }).client.healthRecords.list({ ...nano, dataType: "x" }),
    error("protocol"),
  );
  await assert.rejects(
    fixture({ group: "bad" }).client.samples.details({
      ...range,
      polymerizeWith: [{ dataTypeName: "x" }],
    }),
    error("protocol"),
  );
  await assert.rejects(
    fixture({ hasMoreData: true }).client.activities.list(range),
    error("protocol"),
  );
  await assert.rejects(
    fixture({ resultCode: 7, sportReports: [] }).client.reports.get({
      activityType: ["running"],
    }),
    error("provider-error"),
  );
});
test("lossless parser retains nanoseconds that differ below floating point resolution", () => {
  const raw = parseCloudJson(
    '{"startTime":1700000000000000001,"endTime":1700000000000000002,"value":0.25}',
    "lossless-integers",
  );
  assert.equal(raw.startTime, "1700000000000000001");
  assert.equal(raw.endTime, "1700000000000000002");
  assert.equal(raw.value, 0.25);
});
test("invalid exact-time, grouping, dates, cursors and selectors never perform I/O", async () => {
  const f = fixture({});
  const bad = [
    () =>
      f.client.samples.get("x", {
        startTime: 1700000000000000000,
        endTime: 1700000000000000001,
      }),
    () => f.client.samples.get("x", { ...nano, limit: 2001 }),
    () =>
      f.client.samples.details({
        ...range,
        polymerizeWith: [{ dataTypeName: "a", dataCollectorId: "b" }],
      }),
    () =>
      f.client.samples.statistics({
        ...range,
        polymerizeWith: [{ dataTypeName: "x" }],
        groupByTime: {
          duration: 1,
          groupPeriod: { timeZone: "+0000", unit: "day", value: 1 },
        },
      }),
    () =>
      f.client.samples.daily({
        startDay: "20260230",
        endDay: "20260301",
        timeZone: "+0000",
        dataTypes: ["x"],
      }),
    () =>
      f.client.samples.daily({
        startDay: "20261023",
        endDay: "20261024",
        timeZone: "+1460",
        dataTypes: ["x"],
      }),
    () => f.client.activities.list({ ...range, cursor: "a" }),
    () => f.client.collectors.get(".."),
    () => f.client.samples.latest([]),
    () => f.client.healthRecords.list({ ...nano, dataType: "x&injected=y" }),
  ];
  for (const call of bad)
    await assert.rejects(async () => call(), error("invalid-input"));
  assert.equal(f.calls.length, 0);
});
test("native privacy denial and cancellation are explicit and preserve no delivered data", async () => {
  await assert.rejects(
    fixture(
      { healthRecords: [] },
      { headers: { "x-health-app-privacy": "2" } },
    ).client.healthRecords.list({ ...nano, dataType: "x" }),
    error("forbidden"),
  );
  const controller = new AbortController();
  controller.abort();
  const f = fixture({ healthRecords: [] }, { signal: controller.signal });
  await assert.rejects(
    f.client.healthRecords.list({ ...nano, dataType: "x" }),
    error("closed"),
  );
  assert.equal(f.calls.length, 0);
});
test("catalog preserves 104 native type names and 454 field names including clinical and HRV fields", () => {
  assert.equal(Object.keys(huaweiDataTypes).length, 104);
  assert.equal(
    Object.values(huaweiDataTypes).reduce((n, t) => n + t.fields.length, 0),
    454,
  );
  assert.equal(
    huaweiDataTypes["com.huawei.heart_rate_variability"].fields[0].name,
    "heartRateVariabilityRMSSD",
  );
  for (const type of [
    "com.huawei.continuous.ecg_detail",
    "com.huawei.cgm_blood_glucose",
    "com.huawei.instantaneous.blood_pressure",
    "com.huawei.instantaneous.spo2",
  ])
    assert.ok(huaweiDataTypes[type]);
});
test("common getters retain specific APIs and native medical envelopes", async () => {
  const f = fixture((q) =>
      q.url.includes("/healthRecords")
        ? { healthRecords: [record] }
        : q.url.endsWith("/user/basicInfos")
          ? { gender: -1 }
          : q.url.endsWith("/dataCollectors")
            ? { dataCollector: [] }
            : { group: [] },
    ),
    api = createHealthApi({ watch: huaweiDevice(f.client) }),
    watch = await api.start("watch");
  const r = await watch.getSleep(range);
  assert.equal(r.raw.data.healthRecords[0], record);
  for (const name of [
    "getHeartRate",
    "getEcg",
    "getRespiration",
    "getHrv",
    "getSteps",
    "getGlucose",
    "getWeight",
    "getBloodPressure",
    "getOxygenSaturation",
    "getTemperature",
  ])
    assert.ok("raw" in (await watch[name](range)));
  assert.strictEqual(watch.api, f.client);
  assert.equal(watch.specific, undefined);
  assert.ok(
    f.calls.some((c) =>
      c.body?.includes("com.huawei.instantaneous.body.temperature"),
    ),
  );
  await watch.disconnect();
});
function authFixture(overrides = {}) {
  const calls = [];
  const info = {
    client_id: opts.clientId,
    expire_in: 3600,
    open_id: "subject-1",
    scope: grants.join(" "),
    ...overrides.info,
  };
  const token = {
    access_token: "new-access",
    refresh_token: "new-refresh",
    scope: grants.join(" "),
    expires_in: 3600,
    token_type: "Bearer",
    ...overrides.token,
  };
  return {
    calls,
    request: async (q) => {
      calls.push(q);
      return { data: q.url.includes("/token") ? token : info, headers: {} };
    },
  };
}
test("OAuth uses confidential forms, offline authorization and authenticated app-scoped identity", async () => {
  const f = authFixture(),
    oauth = createHuaweiOAuth(providerOpts);
  assert.equal(oauth.config.authorizationParameters.access_type, "offline");
  assert.ok(oauth.config.pkce.unsupportedReason);
  const c = await oauth.exchange({
    ...ctx(f.request),
    code: "decoded+a/b=",
    redirectUri: providerOpts.redirectUri,
    requestedScopes: grants,
  });
  assert.equal(c.providerData.subject, "subject-1");
  assert.equal(c.refreshToken, "new-refresh");
  const form = new URLSearchParams(f.calls[0].body);
  assert.equal(form.get("code"), "decoded+a/b=");
  assert.equal(form.get("client_secret"), "synthetic-secret");
  assert.equal(new URL(f.calls[1].url).hostname, "oauth-api.cloud.huawei.com");
  assert.equal(new URLSearchParams(f.calls[1].body).get("open_id"), "OPENID");
});
test("OAuth rejects wrong app, different subject and extra scope grants", async () => {
  for (const overrides of [
    { info: { client_id: "other-app" } },
    { info: { open_id: "other-user" } },
    { token: { scope: grants.join(" ") + " " + prefix + "heartrate.read" } },
  ]) {
    const f = authFixture(overrides);
    await assert.rejects(
      createHuaweiOAuth(providerOpts).exchange({
        ...ctx(f.request),
        code: "code",
        redirectUri: providerOpts.redirectUri,
        requestedScopes: grants,
      }),
      (e) => e instanceof CloudError,
    );
  }
});
test("refresh returns rotated credentials before identity HTTP and preserves omitted refresh token", async () => {
  const f = authFixture({ token: { refresh_token: undefined } }),
    oauth = createHuaweiOAuth(providerOpts),
    next = await oauth.refresh(ctx(f.request));
  assert.equal(f.calls.length, 1);
  assert.equal(next.refreshToken, credential.refreshToken);
  assert.equal(next.providerData.subject, "subject-1");
  assert.equal(
    new URLSearchParams(f.calls[0].body).get("grant_type"),
    "refresh_token",
  );
});
test("provider verification authenticates token identity and Huawei Health privacy separately", async () => {
  let calls = 0;
  const request = async (q) => {
    calls++;
    return {
      data: q.url.includes("getTokenInfo")
        ? {
            client_id: opts.clientId,
            expire_in: 3600,
            open_id: "subject-1",
            scope: grants.join(" "),
          }
        : { opinion: 1 },
      headers: {},
    };
  };
  const p = createHuaweiProvider(providerOpts);
  assert.deepEqual(await p.verify(ctx(request)), {
    providerUserId: "subject-1",
    scopes: [...grants].sort(),
  });
  assert.equal(calls, 2);
  await assert.rejects(
    p.verify(
      ctx(async (q) => ({
        data: q.url.includes("getTokenInfo")
          ? {
              client_id: opts.clientId,
              expire_in: 3600,
              open_id: "subject-1",
              scope: grants.join(" "),
            }
          : { opinion: 2 },
        headers: {},
      })),
    ),
    error("forbidden"),
  );
});
test("provider snapshots preserve native raw identity, complete manifests and owner-bound cursors", async () => {
  const raw = { healthRecords: [record] },
    f = fixture(raw),
    p = createHuaweiProvider(providerOpts),
    r = await p.fetchPage(ctx(f.request));
  assert.equal(r.hasMore, false);
  assert.equal(r.records.length, 2);
  assert.strictEqual(r.records[0].data.raw, raw);
  assert.equal(r.records[1].data.parts, 1);
  assert.equal(assembleHuaweiWindows(r.records)[0].status, "complete");
  assert.equal(r.cursor.subject, "subject-1");
});
test("provider rejects changed participant, predicate or history configuration before data I/O", async () => {
  const f = fixture({ healthRecords: [] }),
    p = createHuaweiProvider(providerOpts),
    r = await p.fetchPage(ctx(f.request));
  f.calls.length = 0;
  for (const cursor of [
    { ...r.cursor, subject: "other" },
    { ...r.cursor, metric: "other" },
    { ...r.cursor, tag: "0".repeat(64) },
  ])
    await assert.rejects(
      p.fetchPage(ctx(f.request, { cursor })),
      error("protocol"),
    );
  assert.equal(f.calls.length, 0);
  await assert.rejects(
    createHuaweiProvider({
      ...providerOpts,
      historyStartMs: from + 1,
    }).fetchPage(ctx(f.request, { cursor: r.cursor })),
    error("protocol"),
  );
});
test("window splitting emits no completion manifest until every bounded native result is read", async () => {
  let reads = 0;
  const request = async (q) => {
    reads++;
    const t = new URL(q.url).searchParams,
      start = BigInt(t.get("startTime")),
      end = BigInt(t.get("endTime"));
    if (end - start > 43200000000000n) throw new CloudError("capacity");
    return { data: { healthRecords: [record] }, headers: {} };
  };
  const p = createHuaweiProvider(providerOpts),
    first = await p.fetchPage(ctx(request)),
    second = await p.fetchPage(ctx(request, { cursor: first.cursor })),
    third = await p.fetchPage(ctx(request, { cursor: second.cursor }));
  assert.equal(first.records.length, 0);
  assert.equal(second.records.length, 1);
  assert.equal(third.records.length, 2);
  assert.equal(third.hasMore, false);
  assert.equal(
    assembleHuaweiWindows([...second.records, ...third.records])[0].parts
      .length,
    2,
  );
  assert.equal(reads, 3);
});
test("activity pagination keeps native deletions and rejects a stuck cursor", async () => {
  const p = createHuaweiProvider({
      ...providerOpts,
      feeds: [{ kind: "activities", metric: "sleep", scopes: [scope] }],
    }),
    raw = {
      activityRecord: [],
      deletedActivityRecord: [{ id: "deleted-native" }],
      hasMoreData: true,
      cursor: "native-next",
    },
    f = fixture(raw),
    first = await p.fetchPage(ctx(f.request));
  assert.equal(first.records.length, 1);
  assert.deepEqual(
    first.records[0].data.raw.deletedActivityRecord,
    raw.deletedActivityRecord,
  );
  await assert.rejects(
    p.fetchPage(ctx(f.request, { cursor: first.cursor })),
    error("protocol"),
  );
  assert.equal(new URL(f.calls[1].url).searchParams.has("startTime"), false);
});
test("hidden native pagination cannot become a complete sample snapshot", async () => {
  const p = createHuaweiProvider({
    ...providerOpts,
    feeds: [
      {
        kind: "samples",
        metric: "sleep",
        scopes: [scope],
        dataTypeName: "com.huawei.continuous.sleep.fragment",
      },
    ],
  });
  await assert.rejects(
    p.fetchPage(
      ctx(async () => ({
        data: {
          group: [{ sampleSet: [{ cursor: "hidden", samplePoints: [] }] }],
        },
        headers: {},
      })),
    ),
    error("protocol"),
  );
});
test("completed cycles re-read a bounded overlap and stop after the configured cycle budget", async () => {
  const f = fixture({ healthRecords: [] }),
    p = createHuaweiProvider({ ...providerOpts, maxPagesPerCycle: 1 }),
    first = await p.fetchPage(ctx(f.request)),
    next = await p.fetchPage(
      ctx(f.request, { cursor: first.cursor, nowMs: to + 1000 }),
    );
  assert.equal(next.hasMore, true);
  await assert.rejects(
    p.fetchPage(ctx(f.request, { cursor: next.cursor, nowMs: to + 1000 })),
    error("capacity"),
  );
});
test("manifests never combine parts from different reconciliation cycles", async () => {
  const p = createHuaweiProvider(providerOpts),
    f = fixture({ healthRecords: [] }),
    r = await p.fetchPage(ctx(f.request));
  const changed = {
    ...r.records[0],
    data: { ...r.records[0].data, cycle: "other" },
  };
  assert.equal(
    assembleHuaweiWindows([changed, r.records[1]])[0].status,
    "updating",
  );
});
const eventType = "HEALTH_RECORD_EVENT$UPDATE$com.huawei.health.record.sleep",
  secret = randomBytes(32),
  event = {
    openId: "subject-1",
    eventType,
    eventTime: to,
    metaData: [{ metaKey: "id", metaValue: "untrusted" }],
    subscriptionId: "unsigned",
  };
const signature = (e) =>
    createHmac("sha256", secret)
      .update(e.openId + "_" + e.eventType + "_" + e.eventTime)
      .digest("base64"),
  body = (e) => new TextEncoder().encode(JSON.stringify(e));
test("notification verification returns only the documented signed tuple", async () => {
  const verify = createHuaweiNotificationVerifier({
      secretBase64: secret.toString("base64"),
      allowedEventTypes: [eventType],
    }),
    r = await verify({
      body: body(event),
      signatureBase64: signature(event),
      nowMs: to,
    });
  assert.deepEqual(r, { openId: "subject-1", eventType, eventTime: to });
  assert.equal(r.metaData, undefined);
  assert.equal(r.subscriptionId, undefined);
  const changed = {
    ...event,
    metaData: [{ metaKey: "id", metaValue: "another" }],
  };
  assert.deepEqual(
    await verify({
      body: body(changed),
      signatureBase64: signature(event),
      nowMs: to,
    }),
    r,
  );
});
test("notification signature, stale/future timestamps and unknown events fail closed", async () => {
  const verify = createHuaweiNotificationVerifier({
    secretBase64: secret.toString("base64"),
    allowedEventTypes: [eventType],
  });
  for (const e of [
    { ...event, eventTime: to - 400000 },
    { ...event, eventTime: to + 400000 },
    { ...event, eventType: "UNREGISTERED" },
  ])
    await assert.rejects(
      verify({ body: body(e), signatureBase64: signature(e), nowMs: to }),
      error("unauthorized"),
    );
  await assert.rejects(
    verify({
      body: body({ ...event, openId: "attacker" }),
      signatureBase64: signature(event),
      nowMs: to,
    }),
    error("unauthorized"),
  );
});
test("provider webhook only enqueues authorized history, never unsigned metadata or deletion claims", async () => {
  const p = createHuaweiProvider({
      ...providerOpts,
      notifications: {
        secretBase64: secret.toString("base64"),
        events: { [eventType]: ["sleep"] },
      },
    }),
    r = await p.verifyWebhook({
      headers: { "x-notification-signature": signature(event) },
      body: body(event),
      nowMs: to,
      signal: new AbortController().signal,
    });
  assert.deepEqual(r.metrics, ["sleep"]);
  assert.equal(r.providerUserId, "subject-1");
  assert.equal(r.objects, undefined);
  assert.equal(r.records, undefined);
});
test("subscription mutations are explicit, scoped and retain both documented response forms", async () => {
  const calls = [],
    request = async (q) => {
      calls.push(q);
      return { data: q.method === "DELETE" ? null : [], headers: {} };
    },
    admin = createHuaweiSubscriptions({ ...opts, request });
  assert.equal(calls.length, 0);
  const r = await admin.register({
    subscriberId: "enterprise-subscriber",
    eventTypes: [{ type: "HEALTH_RECORD_EVENT", subType: "UPDATE", eventType }],
  });
  assert.ok(Array.isArray(r.data));
  await admin.remove("subscription/id");
  assert.equal(calls[1].method, "DELETE");
  assert.ok(calls[1].url.endsWith("/subscription%2Fid"));
  assert.equal(calls[1].allowEmptyResponse, true);
  assert.ok(
    Array.isArray((await fixture([]).client.subscriptions.list()).data),
  );
});
async function engineFixture(t, extra = {}) {
  const store = await createNodeCloudStore({
      path: ":memory:",
      encryptionKey: randomBytes(32),
    }),
    events = [],
    clock = { now: to };
  let denySync = false;
  const base = createHuaweiProvider({
      ...providerOpts,
      notifications: {
        secretBase64: secret.toString("base64"),
        events: { [eventType]: ["sleep"] },
      },
    }),
    provider = { ...base, rate: { app: [{ limit: 10000, windowMs: 60000 }] } },
    wrapped = {
      invoke: async (name, input) => {
        events.push(name);
        return store.invoke(name, input);
      },
    },
    calls = [];
  const engine = createCloudEngine({
    providers: [provider],
    store: wrapped,
    clock: () => clock.now,
    authorize: ({ action, principalId, target }) => {
      if (
        (principalId !== undefined && principalId !== target.ownerId) ||
        (action === "sync" && denySync)
      )
        throw Error("denied");
    },
    fetch: async (url, init) => {
      calls.push({ url, init });
      events.push(
        url.includes("/token")
          ? "token-http"
          : url.includes("getTokenInfo")
            ? "identity-http"
            : "health-http",
      );
      if (extra.fetch) return extra.fetch(url, init);
      const raw = url.includes("getTokenInfo")
        ? {
            client_id: opts.clientId,
            expire_in: 3600,
            open_id: "subject-1",
            scope: grants.join(" "),
          }
        : url.endsWith("/privacyRecords")
          ? { opinion: 1 }
          : url.includes("/token")
            ? {
                access_token: "rotated-access",
                refresh_token: "rotated-refresh",
                token_type: "Bearer",
                scope: grants.join(" "),
                expires_in: 3600,
              }
            : { healthRecords: [record] };
      return new Response(JSON.stringify(raw), {
        headers: { "content-type": "application/json" },
      });
    },
  });
  t.after(async () => {
    await engine.stop();
    await store.close();
  });
  return {
    engine,
    clock,
    calls,
    events,
    deny: () => {
      denySync = true;
    },
    link: () =>
      engine.link({
        principalId: "owner",
        target: ctx(() => {}).target,
        credential: { ...credential, expiresAtMs: to + 3600000 },
      }),
  };
}
test("actual encrypted engine stores Huawei windows only for the authorized participant", async (t) => {
  const f = await engineFixture(t);
  await f.link();
  await assert.rejects(
    f.engine.read({
      principalId: "intruder",
      accountId: "account",
      metric: "sleep",
    }),
    error("forbidden"),
  );
  await f.engine.enqueue({
    principalId: "owner",
    accountId: "account",
    metric: "sleep",
  });
  assert.equal((await f.engine.runDue())[0].code, "ok");
  const r = await f.engine.read({
    principalId: "owner",
    accountId: "account",
    metric: "sleep",
  });
  assert.equal(r.records.length, 2);
  assert.equal(r.records[0].source.targetUserId, "participant");
  assert.equal(r.records[0].source.providerUserId, "subject-1");
  assert.equal(
    r.records[0].data.raw.healthRecords[0].startTime,
    nano.startTime,
  );
});
test("actual engine persists rotated refresh credentials before verifying their identity", async (t) => {
  const f = await engineFixture(t);
  await f.link();
  f.clock.now = to + 3601000;
  f.events.length = 0;
  await f.engine.enqueue({
    principalId: "owner",
    accountId: "account",
    metric: "sleep",
  });
  assert.equal((await f.engine.runDue())[0].code, "ok");
  const token = f.events.indexOf("token-http"),
    saved = f.events.indexOf("replaceCredential"),
    identity = f.events.indexOf("identity-http");
  assert.ok(token >= 0 && saved > token && identity > saved);
  assert.equal(f.calls.filter((c) => c.url.includes("/token")).length, 1);
});
test("actual engine deduplicates signed Huawei callbacks and rechecks revoked host access", async (t) => {
  const f = await engineFixture(t);
  await f.link();
  const input = {
    headers: { "x-notification-signature": signature(event) },
    body: body(event),
  };
  assert.deepEqual(await f.engine.ingestWebhook("huawei", input), {
    duplicate: false,
    queued: 1,
  });
  assert.deepEqual(await f.engine.ingestWebhook("huawei", input), {
    duplicate: true,
    queued: 0,
  });
  f.deny();
  assert.equal((await f.engine.runDue())[0].code, "forbidden");
  assert.equal(
    f.calls.filter((c) => c.url.includes("/healthRecords")).length,
    0,
  );
});
