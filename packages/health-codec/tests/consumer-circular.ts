import { createHealthApi } from "health-codec/api";
import { circularDevice } from "health-codec/local/circular";
import type {
  NativeHealthBridge,
  HealthHistoryPage,
} from "health-codec/local/health";
declare const bridge: NativeHealthBridge;
async function hints() {
  const options = {
      bridge,
      targetUserId: "owner",
      deviceId: "phone-store",
      connectionId: "sync",
      originAppIds: ["observed.publisher"],
    },
    q = { fromTimeMs: 0, toTimeMs: 1 };
  const android = createHealthApi({
    r: circularDevice({
      ...options,
      provider: "health-connect",
      temperatureRecord: "skinTemperature",
    }),
  }).device("r");
  await android.start({ metrics: ["hrvRmssd", "skinTemperature", "exercise"] });
  const t = await android.getTemperature(q);
  if (t.status === "ok")
    for (const c of t.raw.changes)
      if (c.type === "upsert") {
        const d: Float64Array = c.record.deltasCelsius;
        void d;
      }
  const a = await android.getActivity(q);
  if (a.status === "ok")
    for (const c of a.raw.changes) if (c.type === "upsert") c.record.routeState;
  const h = await android.getHrv(q);
  if (h.status === "ok") {
    const p: HealthHistoryPage<"hrvRmssd"> = h.raw;
    void p;
  }
  await android.api.beginChanges("skinTemperature");
  const noTemp = createHealthApi({
    r: circularDevice({ ...options, provider: "health-connect" }),
  }).device("r");
  // @ts-expect-error No native temperature identifier is assumed from brand marketing.
  noTemp.getTemperature(q);
  // @ts-expect-error Android HRV keeps its native RMSSD identifier.
  noTemp.start({ metrics: ["hrvSdnn"] });
  const ios = createHealthApi({
    r: circularDevice({
      ...options,
      provider: "healthkit",
      temperatureRecord: "bodyTemperature",
    }),
  }).device("r");
  const x = await ios.getTemperature(q);
  if (x.status === "ok")
    for (const c of x.raw.changes)
      if (c.type === "upsert") {
        const v: number = c.record.value;
        void v;
      }
  circularDevice({
    ...options,
    provider: "healthkit",
    // @ts-expect-error Not a HealthKit record family.
    temperatureRecord: "skinTemperature",
  });
  // @ts-expect-error No direct ECG export is invented from a product's ECG feature.
  ios.getEcg();
  // @ts-expect-error HealthKit has no Android changes-token constructor.
  ios.api.beginChanges("sleep");
}
void hints;
