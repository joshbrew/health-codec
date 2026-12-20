/** Offline shape example. No credentials, network requests or device access. */
import { createHuaweiClient } from "../dist/cloud/huawei.js";
import { huaweiDevice } from "../dist/api/sources.js";
import { createHealthApi } from "../dist/api/index.js";
const client = createHuaweiClient({
  clientId: "synthetic-app",
  appVersion: "and_wear_1",
  accessToken: "synthetic-unused",
  request: async () => ({
    data: {
      healthRecords: [
        {
          dataTypeName: "com.huawei.health.record.sleep",
          startTime: "1792713600000000000",
          endTime: "1792742400000000000",
          value: [{ fieldName: "all_sleep_time", integerValue: 480 }],
        },
      ],
    },
    headers: { "x-health-app-privacy": "1" },
  }),
});
const watch = await createHealthApi({ watch: huaweiDevice(client) }).start(
  "watch",
);
try {
  const result = await watch.getSleep({
    fromMs: Date.UTC(2026, 9, 23),
    toMs: Date.UTC(2026, 9, 24),
  });
  console.log(JSON.stringify(result.raw.data));
} finally {
  await watch.disconnect();
}
