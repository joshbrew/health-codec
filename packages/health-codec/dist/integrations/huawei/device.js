// src/integrations/huawei/device.ts
import { defineHealthDevice } from "../../api/index.js";
import { configured, reading } from "../../api/configured.js";

// src/cloud/helpers.ts
var errorCodes = /* @__PURE__ */ new Set(["invalid-input", "forbidden", "unauthorized", "reauthorization-required", "rate-limited", "transient", "provider-error", "protocol", "deadline", "closed", "stale", "capacity", "store"]);
var CloudError = class extends Error {
  code;
  retryAtMs;
  upstreamStatus;
  constructor(code, retryAtMs, upstreamStatus) {
    const safe = errorCodes.has(code) ? code : "provider-error";
    super(`Cloud operation failed: ${safe}`);
    this.name = "CloudError";
    this.code = safe;
    if (Number.isSafeInteger(retryAtMs) && retryAtMs >= 0) this.retryAtMs = retryAtMs;
    if (Number.isSafeInteger(upstreamStatus) && upstreamStatus >= 0 && upstreamStatus <= 1e6) this.upstreamStatus = upstreamStatus;
  }
};

// src/integrations/huawei/cloud/client.ts
function hwInteger(v, min = 0, max = Number.MAX_SAFE_INTEGER) {
  if (!Number.isSafeInteger(v) || v < min || v > max)
    throw new CloudError("invalid-input");
  return v;
}
var epoch2000 = 946684800000000000n;
var epoch2100 = 4102444800000000000n;
function nano(v) {
  if (typeof v !== "string" && typeof v !== "bigint")
    throw new CloudError("invalid-input");
  const s = String(v);
  if (!/^\d{19}$/.test(s) || BigInt(s) < epoch2000 || BigInt(s) >= epoch2100)
    throw new CloudError("invalid-input");
  return s;
}
function huaweiNanoseconds(ms) {
  return nano(BigInt(hwInteger(ms)) * 1000000n);
}

// src/integrations/huawei/device.ts
function huaweiDevice(client) {
  const sample = (type, q) => reading(
    client.samples.details({
      ...q,
      polymerizeWith: [{ dataTypeName: type }]
    })
  );
  return defineHealthDevice({
    ...configured("huawei", client),
    getSleep: (q) => reading(
      client.healthRecords.list({
        startTime: huaweiNanoseconds(q.fromMs),
        endTime: huaweiNanoseconds(q.toMs),
        dataType: "com.huawei.health.record.sleep",
        subDataType: ["com.huawei.continuous.sleep.fragment"]
      })
    ),
    getHeartRate: (q) => sample("com.huawei.instantaneous.heart_rate", q),
    getHrv: (q) => sample("com.huawei.heart_rate_variability", q),
    getSteps: (q) => sample("com.huawei.continuous.steps.delta", q),
    getGlucose: (q) => sample("com.huawei.instantaneous.blood_glucose", q),
    getWeight: (q) => sample("com.huawei.instantaneous.body_weight", q),
    getBloodPressure: (q) => sample("com.huawei.instantaneous.blood_pressure", q),
    getOxygenSaturation: (q) => sample("com.huawei.instantaneous.spo2", q),
    getTemperature: (q) => sample("com.huawei.instantaneous.body.temperature", q),
    /** Stored ECG report and its linked detail dataset, subject to heart-health approval; no live waveform is implied. */
    getEcg: (q) => reading(
      client.healthRecords.list({
        startTime: huaweiNanoseconds(q.fromMs),
        endTime: huaweiNanoseconds(q.toMs),
        dataType: "com.huawei.continuous.ecg_record",
        subDataType: ["com.huawei.continuous.ecg_detail"]
      })
    ),
    getRespiration: (q) => sample("com.huawei.instantaneous.breathe_rate", q),
    getActivity: (q) => reading(client.activities.list(q)),
    getProfile: () => reading(client.profile.basic()),
    getDevices: () => reading(client.collectors.list())
  });
}
export {
  huaweiDevice
};
