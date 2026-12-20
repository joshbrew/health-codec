import { CloudError } from "../../../cloud/helpers.js";
import { json } from "../../../cloud/helpers.js";
import type {
  CloudContext,
  CloudResponse,
  Json,
} from "../../../cloud/types.js";
import type * as M from "./models.js";
import type * as R from "./requests.js";
export * from "./models.js";
export * from "./requests.js";
export { huaweiDataTypes } from "./data-types.js";
export type { HuaweiDataType, HuaweiFieldName } from "./data-types.js";
export const huaweiHealthOrigin = "https://health-api.cloud.huawei.com";
export const huaweiLoginOrigin = "https://oauth-login.cloud.huawei.com";
export const huaweiTokenInfoOrigin = "https://oauth-api.cloud.huawei.com";
export function hwText(v: unknown, max = 1000): string {
  if (
    typeof v !== "string" ||
    !v.length ||
    v.length > max ||
    /[\x00-\x1f\x7f]/.test(v)
  )
    throw new CloudError("invalid-input");
  return v;
}
export function hwInteger(
  v: unknown,
  min = 0,
  max = Number.MAX_SAFE_INTEGER,
): number {
  if (!Number.isSafeInteger(v) || (v as number) < min || (v as number) > max)
    throw new CloudError("invalid-input");
  return v as number;
}
export function hwObject(v: unknown): Record<string, unknown> {
  if (!v || typeof v !== "object" || Array.isArray(v))
    throw new CloudError("protocol");
  return v as Record<string, unknown>;
}
const day = 86400000,
  epoch2000 = 946684800000000000n,
  epoch2100 = 4102444800000000000n;
const dataType = (v: unknown) => {
  const s = hwText(v, 300);
  if (!/^[A-Za-z][A-Za-z0-9_.-]*$/.test(s))
    throw new CloudError("invalid-input");
  return s;
};
const pathId = (v: unknown) => {
  const s = hwText(v, 2000);
  if (s === "." || s === "..") throw new CloudError("invalid-input");
  return encodeURIComponent(s);
};
const values = <T>(v: readonly T[], check: (x: T) => unknown, max = 20) => {
  if (!Array.isArray(v) || !v.length || v.length > max)
    throw new CloudError("invalid-input");
  return v.map(check);
};
const cursor = (v: string) => hwText(v, 1000); // Official examples use Base64, despite the table saying lower-case letters/digits.
function nano(v: unknown): string {
  if (typeof v !== "string" && typeof v !== "bigint")
    throw new CloudError("invalid-input");
  const s = String(v);
  if (!/^\d{19}$/.test(s) || BigInt(s) < epoch2000 || BigInt(s) >= epoch2100)
    throw new CloudError("invalid-input");
  return s;
}
export function huaweiNanoseconds(ms: number): string {
  return nano(BigInt(hwInteger(ms)) * 1000000n);
}
function nanoRange(input: R.HuaweiNanoRange) {
  const start = nano(input.startTime),
    end = nano(input.endTime);
  if (
    BigInt(end) <= BigInt(start) ||
    BigInt(end) - BigInt(start) > 31n * 86400000000000n
  )
    throw new CloudError("invalid-input");
  return { startTime: start, endTime: end };
}
function range(input: R.HuaweiTimeRange, maxDays: number) {
  const start = hwInteger(input.fromMs, 1388505600000, 9999999999999),
    end = hwInteger(
      input.toMs,
      start + 1,
      Math.min(9999999999999, start + maxDays * day),
    );
  return { startTime: start, endTime: end };
}
function calendar(v: unknown): string {
  const s = hwText(v, 8);
  if (!/^\d{8}$/.test(s) || s < "20140101")
    throw new CloudError("invalid-input");
  const iso = s.slice(0, 4) + "-" + s.slice(4, 6) + "-" + s.slice(6);
  const t = Date.parse(iso + "T00:00:00Z");
  if (!Number.isFinite(t) || new Date(t).toISOString().slice(0, 10) !== iso)
    throw new CloudError("invalid-input");
  return s;
}
const zone = (v: unknown) => {
  const s = hwText(v, 5);
  if (
    !/^[+-](?:0\d|1[0-4])[0-5]\d$/.test(s) ||
    (Number(s.slice(1, 3)) === 14 && s.slice(3) !== "00")
  )
    throw new CloudError("invalid-input");
  return s;
};
function days(input: R.HuaweiDayRange) {
  const start = calendar(input.startDay),
    end = calendar(input.endDay),
    parse = (s: string) =>
      Date.parse(s.slice(0, 4) + "-" + s.slice(4, 6) + "-" + s.slice(6));
  if (end < start || parse(end) - parse(start) > 31 * day)
    throw new CloudError("invalid-input");
  return { startDay: start, endDay: end, timeZone: zone(input.timeZone) };
}
function page(input: R.HuaweiPageQuery = {}, max = 2000) {
  return {
    ...(input.limit === undefined
      ? {}
      : { limit: hwInteger(input.limit, 0, max) }),
    ...(input.cursor === undefined ? {} : { cursor: cursor(input.cursor) }),
  };
}
function selectors(input: readonly R.HuaweiSampleSelector[]) {
  return values(input, (p) => {
    if ((p.dataTypeName === undefined) === (p.dataCollectorId === undefined))
      throw new CloudError("invalid-input");
    return p.dataTypeName === undefined
      ? { dataCollectorId: hwText(p.dataCollectorId, 2000) }
      : { dataTypeName: dataType(p.dataTypeName) };
  });
}
function grouping(g: R.HuaweiGrouping) {
  if ((g.duration === undefined) === (g.groupPeriod === undefined))
    throw new CloudError("invalid-input");
  if (g.duration !== undefined) return { duration: hwInteger(g.duration, 1) };
  const p = g.groupPeriod!;
  if (!["day", "week", "month"].includes(p.unit))
    throw new CloudError("invalid-input");
  return {
    groupPeriod: {
      timeZone: zone(p.timeZone),
      unit: p.unit,
      value: hwInteger(p.value, 1),
    },
  };
}
function validateLongs(value: Json) {
  if (Array.isArray(value)) for (const v of value) validateLongs(v);
  else if (value && typeof value === "object")
    for (const [k, v] of Object.entries(value)) {
      if (
        /^(?:startTime|endTime|modifyTime|lastUpdateTime|longValue|sectionTime|deauthorizedTime)$/.test(
          k,
        ) &&
        typeof v === "number" &&
        !Number.isSafeInteger(v)
      )
        throw new CloudError("protocol");
      validateLongs(v);
    }
}
export interface HuaweiClientOptions {
  readonly request: CloudContext["request"];
  readonly accessToken: string;
  readonly clientId: string;
  /** E.g. and_wear_2.0.0.301; required by the common routing reference. */ readonly appVersion: string;
  readonly signal?: AbortSignal;
  readonly traceId?: () => string;
}
/** Independent, inert, read-only REST tree. The host transport owns byte/deadline/rate/abort limits. Every health response retains native body + bounded transport headers. */
export function createHuaweiClient(options: HuaweiClientOptions) {
  const token = hwText(options.accessToken, 16384),
    clientId = hwText(options.clientId, 128),
    version = hwText(options.appVersion, 128),
    request = options.request,
    signal = options.signal,
    trace = options.traceId;
  if (
    typeof request !== "function" ||
    (trace !== undefined && typeof trace !== "function") ||
    /[\s]/.test(token + clientId + version)
  )
    throw new CloudError("invalid-input");
  const read = async <T>(
    path: string,
    query: Record<string, unknown> = {},
    body?: unknown,
    contentType = "application/json",
  ): Promise<CloudResponse<T>> => {
    if (signal?.aborted) throw new CloudError("closed");
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(query))
      for (const item of Array.isArray(value) ? value : [value])
        search.append(key, String(item));
    const response = await request({
      url:
        huaweiHealthOrigin +
        "/healthkit/v2" +
        path +
        (search.size ? "?" + search : ""),
      method: body === undefined ? "GET" : "POST",
      headers: {
        authorization: "Bearer " + token,
        "content-type": contentType,
        "x-client-id": clientId,
        "x-version": version,
        ...(trace ? { "x-caller-trace-id": hwText(trace(), 128) } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      numericMode: "lossless-integers",
    });
    if (signal?.aborted) throw new CloudError("closed");
    const raw = json(response.data);
    validateLongs(raw);
    if (!Array.isArray(raw)) {
      const row = hwObject(raw);
      if (
        row.error !== undefined ||
        (row.errorCode !== undefined && row.errorCode !== 0) ||
        (row.resultCode !== undefined && row.resultCode !== 0)
      )
        throw new CloudError("provider-error");
    }
    if (response.headers["x-health-app-privacy"] === "2")
      throw new CloudError("forbidden");
    return response as unknown as CloudResponse<T>;
  };
  const arrayResponse = async <T>(
    result: Promise<CloudResponse<T>>,
    field: string,
    max = 10000,
  ) => {
    const r = await result,
      a = hwObject(r.data)[field];
    if (!Array.isArray(a) || a.length > max) throw new CloudError("protocol");
    for (const x of a) hwObject(x);
    return r;
  };
  return Object.freeze({
    collectors: Object.freeze({
      list: (
        input: {
          readonly dataTypeName?: string;
          readonly cursor?: string;
        } = {},
      ) =>
        arrayResponse(
          read<R.HuaweiCollectorPage>("/dataCollectors", {
            ...(input.dataTypeName === undefined
              ? {}
              : { dataTypeName: dataType(input.dataTypeName) }),
            ...(input.cursor === undefined
              ? {}
              : { cursor: cursor(input.cursor) }),
          }),
          "dataCollector",
        ),
      get: (id: string) =>
        read<M.HuaweiDataCollector>("/dataCollectors/" + pathId(id)),
    }),
    samples: Object.freeze({
      /** Collector change log; deletion entries stay native. Cursor lifetime/expiry must be handled by the host. */
      history: (id: string, input: R.HuaweiPageQuery = {}) =>
        read<R.HuaweiSampleHistory>(
          "/dataCollectors/" + pathId(id) + "/sampleSets/history",
          page(input, 1000),
        ),
      /** Exact collector data, with 19-digit nanosecond window and native pagination. */
      get: (id: string, input: R.HuaweiNanoRange & R.HuaweiPageQuery) => {
        const t = nanoRange(input);
        return arrayResponse(
          read<R.HuaweiSamplePage>(
            "/dataCollectors/" +
              pathId(id) +
              "/sampleSets/" +
              t.startTime +
              "-" +
              t.endTime,
            page(input),
          ),
          "samplePoints",
          2000,
        );
      },
      /** Native convergence rules apply; this is not a promise of unmodified hardware samples. At most 30 days. */
      details: (input: R.HuaweiSampleQuery) =>
        arrayResponse(
          read<R.HuaweiGroups>(
            "/sampleSet:polymerize",
            {},
            {
              ...range(input, 30),
              polymerizeWith: selectors(input.polymerizeWith),
            },
          ),
          "group",
        ),
      statistics: (input: R.HuaweiStatisticsQuery) =>
        arrayResponse(
          read<R.HuaweiGroups>(
            "/sampleSet:polymerize",
            {},
            {
              ...range(input, 31),
              polymerizeWith: selectors(input.polymerizeWith),
              ...(input.groupByTime === undefined
                ? {}
                : { groupByTime: grouping(input.groupByTime) }),
            },
          ),
          "group",
        ),
      daily: (
        input: R.HuaweiDayRange & { readonly dataTypes: readonly string[] },
      ) =>
        arrayResponse(
          read<R.HuaweiGroups>(
            "/sampleSet:dailyPolymerize",
            {},
            { ...days(input), dataTypes: values(input.dataTypes, dataType) },
          ),
          "group",
        ),
      /** Availability of a type on this route is narrower than the complete native data-type catalog. */
      latest: async <const Type extends string>(dataTypes: readonly Type[]) => {
        const r = await read<R.HuaweiLatestSamples<Type>>(
          "/sampleSets/latestSamplePoint",
          { dataType: values(dataTypes, dataType) },
        );
        hwObject(r.data.samplePoints);
        return r;
      },
      /** Requires Huawei Health >=14.0.8.300. Native summary boundaries are milliseconds. */
      dailyActivity: (input: R.HuaweiDayRange) =>
        arrayResponse(
          read<R.HuaweiDailyActivity>(
            "/sampleSet:dailyActivitySummary",
            {},
            days(input),
          ),
          "dailyActivitySummary",
        ),
    }),
    activities: Object.freeze({
      /** Cursor continuations do not resend the initial window. Omitting sourceType excludes manually entered workouts upstream. */
      list: async (input: R.HuaweiActivityQuery & R.HuaweiActivityFilters) => {
        const q: Record<string, unknown> =
          input.cursor === undefined
            ? range(input as R.HuaweiTimeRange, 31)
            : { cursor: cursor(input.cursor) };
        if (
          input.cursor !== undefined &&
          (input.fromMs !== undefined || input.toMs !== undefined)
        )
          throw new CloudError("invalid-input");
        if (input.order !== undefined) {
          if (input.order !== "endTimeDesc")
            throw new CloudError("invalid-input");
          q.order = input.order;
        }
        if (input.activityType !== undefined)
          q.activityType = values(
            input.activityType,
            (v) => hwInteger(v, 0, 65535),
            1000,
          );
        if (input.detailDataType !== undefined)
          q.detailDataType = values(input.detailDataType, dataType);
        if (input.sourceType !== undefined)
          q.sourceType = values(input.sourceType, (v) => hwInteger(v, 0, 5), 6);
        const r = await read<R.HuaweiActivityPage>("/activityRecords", q);
        for (const k of ["activityRecord", "deletedActivityRecord"] as const)
          if (r.data[k] !== undefined) {
            if (!Array.isArray(r.data[k]) || r.data[k]!.length > 10000)
              throw new CloudError("protocol");
          }
        if (
          (r.data.hasMoreData !== undefined &&
            typeof r.data.hasMoreData !== "boolean") ||
          (r.data.hasMoreData && !r.data.cursor)
        )
          throw new CloudError("protocol");
        return r;
      },
    }),
    healthRecords: Object.freeze({
      list: <const Type extends string>(
        input: R.HuaweiHealthRecordQuery<Type>,
      ) =>
        arrayResponse(
          read<R.HuaweiHealthRecordPage<Type>>("/healthRecords", {
            ...nanoRange(input),
            dataType: dataType(input.dataType),
            ...(input.subDataType === undefined
              ? {}
              : { subDataType: values(input.subDataType, dataType) }),
          }),
          "healthRecords",
        ),
      forCollector: (
        id: string,
        input: R.HuaweiNanoRange & R.HuaweiPageQuery,
      ) =>
        arrayResponse(
          read<R.HuaweiHealthRecordPage>(
            "/dataCollectors/" + pathId(id) + "/healthRecords",
            { ...nanoRange(input), ...page(input) },
          ),
          "healthRecords",
          2000,
        ),
    }),
    profile: Object.freeze({
      privacy: async () => {
        const r = await read<R.HuaweiPrivacy>("/profile/privacyRecords");
        if (![1, 2, 3].includes(r.data.opinion))
          throw new CloudError("protocol");
        return r;
      },
      scopes: (lang: string) =>
        read<R.HuaweiConsent>("/consents/" + pathId(clientId), {
          lang: hwText(lang, 32),
        }),
      basic: () => read<R.HuaweiBasicInfo>("/user/basicInfos"),
    }),
    goals: (id: "900200006" | "900200007" | "900200008" | "900200009") => {
      if (!["900200006", "900200007", "900200008", "900200009"].includes(id))
        throw new CloudError("invalid-input");
      return read<R.HuaweiGoals>("/sampleConfigs", { type: "9002", id });
    },
    subscriptions: Object.freeze({
      list: async () => {
        const r = await read<R.HuaweiSubscriptionResult>("/subscriptions"),
          rows = Array.isArray(r.data)
            ? r.data
            : hwObject(r.data).subscriptions;
        if (!Array.isArray(rows) || rows.length > 10000)
          throw new CloudError("protocol");
        for (const row of rows) hwObject(row);
        return r;
      },
      achievements: (id: string) =>
        arrayResponse(
          read<R.HuaweiAchievements>(
            "/subscriptions/" + pathId(id) + "/achievedRecord",
          ),
          "achieveRecords",
        ),
    }),
    /** Upstream asks callers to wait at least 5 minutes between sync-receipt checks. This client installs no timer. */
    sync: Object.freeze({
      latest: () =>
        read<R.HuaweiSyncReceipt>(
          "/cloudSyncMessages/receipts",
          { dataType: "all" },
          undefined,
          "application/xml",
        ),
    }),
    performance: Object.freeze({
      /** Special access required, beyond having a token with sportsability.read. */ latest:
        (timeZone: string) =>
          read<R.HuaweiLatestPerformance>("/athleticPerformance/latest", {
            timeZone: zone(timeZone),
          }),
      history: (
        input: R.HuaweiDayRange & {
          readonly types?: readonly (
            "runningAbility" | "condition" | "fitness" | "fatigue"
          )[];
        },
      ) => {
        const q: Record<string, unknown> = days(input);
        if (input.types !== undefined)
          q.types = values(
            input.types,
            (v) => {
              if (
                !["runningAbility", "condition", "fitness", "fatigue"].includes(
                  v,
                )
              )
                throw new CloudError("invalid-input");
              return v;
            },
            4,
          );
        return read<R.HuaweiPerformanceHistory>("/athleticPerformance", q);
      },
    }),
    trends: Object.freeze({
      /** Public reference currently restricts language to zh-CN and requires special access. */ get: (input: {
        readonly dataType: string;
        readonly timeZone: string;
      }) =>
        arrayResponse(
          read<R.HuaweiTrends>("/healthTrends", {
            dataType: dataType(input.dataType),
            lang: "zh-CN",
            timeZone: zone(input.timeZone),
          }),
          "healthTrendReports",
        ),
    }),
    reports: Object.freeze({
      /** Special access required. These native scores are never recomputed as measurements. */ get: (input: {
        readonly activityType: readonly (
          "walking" | "running" | "cycling" | "jumping" | "cumulative"
        )[];
        readonly timeZone?: string;
      }) =>
        arrayResponse(
          read<R.HuaweiScores>("/sportReports", {
            activityType: values(
              input.activityType,
              (v) => {
                if (
                  ![
                    "walking",
                    "running",
                    "cycling",
                    "jumping",
                    "cumulative",
                  ].includes(v)
                )
                  throw new CloudError("invalid-input");
                return v;
              },
              5,
            ),
            ...(input.timeZone === undefined
              ? {}
              : { timeZone: zone(input.timeZone) }),
          }),
          "sportReports",
        ),
    }),
  });
}
export type HuaweiClient = ReturnType<typeof createHuaweiClient>;
