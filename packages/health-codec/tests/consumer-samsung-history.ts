import { createHealthApi } from "health-codec/api";
import { samsungHealthDevice } from "health-codec/local/samsung";
import type {
  NativeHealthBridge,
  HealthHistoryPage,
} from "health-codec/local/health";
declare const bridge: NativeHealthBridge;
async function hints() {
  const d = createHealthApi({
      s: samsungHealthDevice({
        bridge,
        targetUserId: "owner",
        deviceId: "phone",
        connectionId: "sync",
        originAppIds: ["observed.publisher"],
      }),
    }).device("s"),
    q = { fromTimeMs: 0, toTimeMs: 1 };
  await d.start({ metrics: ["sleep", "exercise", "basalMetabolicRate"] });
  const s = await d.getSleep(q);
  if (s.status === "ok") {
    const p: HealthHistoryPage<"sleep"> = s.raw;
    for (const c of p.changes) if (c.type === "upsert") c.record.stages;
  }
  const a = await d.getActivity(q);
  if (a.status === "ok")
    for (const c of a.raw.changes)
      if (c.type === "upsert") {
        if (c.record.metric === "exercise") {
          c.record.laps;
          // @ts-expect-error Sessions do not become scalar energy records.
          c.record.value;
        } else {
          const n: number = c.record.value;
          void n;
          // @ts-expect-error Quantities do not have exercise routes.
          c.record.route;
        }
      }
  await d.api.beginChanges("exercise");
  const bp = await d.getBloodPressure(q);
  if (bp.status === "ok") {
    for (const c of bp.raw.changes) if (c.type === "upsert") {
      const pair: readonly [number, number, "mmHg"] = [c.record.systolic, c.record.diastolic, c.record.unit];
      void pair;
      // @ts-expect-error Paired pressure is not a scalar measurement.
      c.record.value;
    }
  }
  const food = await d.getNutrition(q);
  if (food.status === "ok") {
    for (const c of food.raw.changes) if (c.type === "upsert") {
      for (const nutrient of c.record.nutrients) {
        const unit: "g" | "kcal" = nutrient.unit;
        const value: number = nutrient.value;
        void unit; void value;
      }
      // @ts-expect-error Nutrition components do not become a quantity series.
      c.record.values;
    }
  }
  const height: HealthHistoryPage<"height"> = await d.api.historyPage({ ...q, metric: "height" });
  void height;
  for await (const page of d.api.history({ ...q, metric: "sleep" })) {
    for (const c of page.changes) if (c.type === "upsert") {
      c.record.stages;
      // @ts-expect-error Sleep history does not become a scalar quantity.
      c.record.value;
    }
  }
  const cursor = await d.api.beginChanges("bloodPressure");
  const changes = await d.api.changesPage({ metric: "bloodPressure", cursor });
  for (const c of changes.changes) if (c.type === "upsert") {
    const mmHg: "mmHg" = c.record.unit;
    void mmHg;
    // @ts-expect-error Paired native changes do not have a sleep stage array.
    c.record.stages;
  }
  for await (const page of d.api.changes({ metric: "bloodPressure", cursor })) {
    for (const c of page.changes) if (c.type === "upsert") c.record.diastolic;
  }
  // @ts-expect-error The published mapping does not establish HRV sharing.
  d.getHrv();
  // @ts-expect-error Live optical data is not stored history.
  d.getPpg();
  // @ts-expect-error No guessed native skin-temperature mapping.
  d.start({ metrics: ["skinTemperature"] });
  // @ts-expect-error Native publisher selection is mandatory.
  samsungHealthDevice({
    bridge,
    targetUserId: "owner",
    deviceId: "phone",
    connectionId: "x",
  });
}
void hints;
