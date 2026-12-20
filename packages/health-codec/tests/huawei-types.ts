import {
  createHuaweiClient,
  createHuaweiProvider,
  createHuaweiOAuth,
  huaweiDataTypes,
  huaweiNanoseconds,
} from "../dist/cloud/huawei.js";
import type {
  HuaweiSamplePoint,
  HuaweiFieldName,
  HuaweiTimeRange,
  HuaweiWindowPart,
} from "../dist/cloud/huawei.js";
import { huaweiDevice } from "../dist/api/sources.js";
import { createHealthApi } from "../dist/api/index.js";
const request = async () => ({ data: {}, headers: {} }),
  client = createHuaweiClient({
    request,
    clientId: "app",
    appVersion: "and_wear_1",
    accessToken: "synthetic",
  });
const query: HuaweiTimeRange = {
  fromMs: Date.UTC(2026, 9, 23),
  toMs: Date.UTC(2026, 9, 24),
};
async function consumer() {
  const page = await client.samples.get("collector", {
    startTime: huaweiNanoseconds(query.fromMs),
    endTime: BigInt(huaweiNanoseconds(query.toMs)),
    limit: 2000,
  });
  const point: HuaweiSamplePoint | undefined = page.data.samplePoints[0];
  const time: string | number | undefined = point?.startTime;
  void time;
  const sleep = await createHealthApi({ watch: huaweiDevice(client) }).start(
    "watch",
  );
  const result = await sleep.getSleep(query);
  if ("raw" in result) {
    const rows = result.raw.data.healthRecords;
    const nativeTime: string | number | undefined = rows[0]?.startTime;
    void nativeTime;
    const name: string | undefined = rows[0]?.value[0]?.fieldName;
    void name;
  }
  const latest = await client.samples.latest([
    "com.huawei.heart_rate_variability",
  ]);
  const field: "heartRateVariabilityRMSSD" | undefined =
    latest.data.samplePoints["com.huawei.heart_rate_variability"]?.value[0]
      ?.fieldName;
  void field;
  await sleep.api.performance.latest("+0800");
  await sleep.api.samples.statistics({
    ...query,
    polymerizeWith: [{ dataTypeName: "com.huawei.instantaneous.heart_rate" }],
    groupByTime: { duration: 60000 },
  });
  await client.samples.get("collector", {
    // @ts-expect-error Native nanoseconds cannot be supplied as rounded Number values.
    startTime: 1700000000000000000,
    // @ts-expect-error Native nanoseconds cannot be supplied as rounded Number values.
    endTime: 1700000000000000001,
  });
  await client.samples.details({
    ...query,
    // @ts-expect-error Select exactly one native collector or data type.
    polymerizeWith: [{ dataTypeName: "x", dataCollectorId: "y" }],
  });
  // @ts-expect-error Native API is canonical; no second alias.
  sleep.specific;
}
const field: HuaweiFieldName<"com.huawei.heart_rate_variability"> =
  "heartRateVariabilityRMSSD";
void field;
// @ts-expect-error Native field names are device/data-type specific.
const wrong: HuaweiFieldName<"com.huawei.heart_rate_variability"> = "bpm";
void wrong;
const unit: string =
  huaweiDataTypes["com.huawei.heart_rate_variability"].fields[0].unit;
void unit;
const oauth = createHuaweiOAuth({
  clientId: "app",
  clientSecret: "synthetic",
  redirectUri: "https://example.test/callback",
  scopes: ["https://www.huawei.com/healthkit/sleep.read"],
});
void oauth;
const provider = createHuaweiProvider({
  clientId: "app",
  clientSecret: "synthetic",
  appVersion: "and_wear_1",
  redirectUri: "https://example.test/callback",
  scopes: ["https://www.huawei.com/healthkit/sleep.read"],
  historyStartMs: query.fromMs,
  feeds: [
    {
      metric: "sleep",
      scopes: ["https://www.huawei.com/healthkit/sleep.read"],
      kind: "health-records",
      dataType: "com.huawei.health.record.sleep",
    },
  ],
});
void provider;
declare const part: HuaweiWindowPart;
part.raw;
void consumer;
