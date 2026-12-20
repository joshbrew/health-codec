import { defineHealthDevice } from "../../api/index.js";
import { configured, reading } from "../../api/configured.js";
import { huaweiNanoseconds } from "./cloud/client.js";
import type {
  HuaweiClient,
  HuaweiTimeRange,
  HuaweiActivityQuery,
  HuaweiActivityFilters,
} from "./cloud/client.js";
/** Familiar getters retain native body + response headers. Samples use Huawei convergence rules; waveform PPG/EEG is not inferred from stored health records. */
export function huaweiDevice(client: HuaweiClient) {
  const sample = (type: string, q: HuaweiTimeRange) =>
    reading(
      client.samples.details({
        ...q,
        polymerizeWith: [{ dataTypeName: type }],
      }),
    );
  return defineHealthDevice({
    ...configured("huawei", client),
    getSleep: (q: HuaweiTimeRange) =>
      reading(
        client.healthRecords.list({
          startTime: huaweiNanoseconds(q.fromMs),
          endTime: huaweiNanoseconds(q.toMs),
          dataType: "com.huawei.health.record.sleep",
          subDataType: ["com.huawei.continuous.sleep.fragment"],
        }),
      ),
    getHeartRate: (q: HuaweiTimeRange) =>
      sample("com.huawei.instantaneous.heart_rate", q),
    getHrv: (q: HuaweiTimeRange) =>
      sample("com.huawei.heart_rate_variability", q),
    getSteps: (q: HuaweiTimeRange) =>
      sample("com.huawei.continuous.steps.delta", q),
    getGlucose: (q: HuaweiTimeRange) =>
      sample("com.huawei.instantaneous.blood_glucose", q),
    getWeight: (q: HuaweiTimeRange) =>
      sample("com.huawei.instantaneous.body_weight", q),
    getBloodPressure: (q: HuaweiTimeRange) =>
      sample("com.huawei.instantaneous.blood_pressure", q),
    getOxygenSaturation: (q: HuaweiTimeRange) =>
      sample("com.huawei.instantaneous.spo2", q),
    getTemperature: (q: HuaweiTimeRange) =>
      sample("com.huawei.instantaneous.body.temperature", q),
    /** Stored ECG report and its linked detail dataset, subject to heart-health approval; no live waveform is implied. */
    getEcg: (q: HuaweiTimeRange) =>
      reading(
        client.healthRecords.list({
          startTime: huaweiNanoseconds(q.fromMs),
          endTime: huaweiNanoseconds(q.toMs),
          dataType: "com.huawei.continuous.ecg_record",
          subDataType: ["com.huawei.continuous.ecg_detail"],
        }),
      ),
    getRespiration: (q: HuaweiTimeRange) =>
      sample("com.huawei.instantaneous.breathe_rate", q),
    getActivity: (q: HuaweiActivityQuery & HuaweiActivityFilters) =>
      reading(client.activities.list(q)),
    getProfile: () => reading(client.profile.basic()),
    getDevices: () => reading(client.collectors.list()),
  });
}
