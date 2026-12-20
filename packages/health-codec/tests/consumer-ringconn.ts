import { createHealthApi } from "health-codec/api";
import {
  ringConnDevice,
  type RingConnSetup,
} from "health-codec/local/ringconn";
import type { NativeHealthBridge } from "health-codec/local/health";
declare const bridge: NativeHealthBridge;
async function hints() {
  const options = {
      bridge,
      targetUserId: "owner",
      deviceId: "phone-store",
      connectionId: "sync",
      originAppIds: ["observed.publisher"],
    },
    android = createHealthApi({
      ring: ringConnDevice({ ...options, provider: "health-connect" }),
    }).device("ring");
  await android.start({ metrics: ["sleep", "skinTemperature"] });
  const r = await android.getTemperature({ fromTimeMs: 0, toTimeMs: 1 });
  if (r.status === "ok")
    for (const change of r.data.temperature.changes)
      if (change.type === "upsert") {
        const deltas: Float64Array = change.record.deltasCelsius,
          baseline: number | undefined = change.record.baselineCelsius;
        void [deltas, baseline];
        // @ts-expect-error Skin delta series never pretends to be a scalar core temperature.
        change.record.value;
      }
  const sleep = await android.getSleep({ fromTimeMs: 0, toTimeMs: 1 });
  if (sleep.status === "ok")
    for (const c of sleep.raw.changes)
      if (c.type === "upsert") c.record.stages[0]?.nativeStage;
  await android.api.beginChanges("skinTemperature");
  // @ts-expect-error No unsupported raw optical getter is invented.
  android.getPpg();
  // @ts-expect-error RingConn's shared-store contract does not promise HRV.
  android.start({ metrics: ["hrvRmssd"] });
  const ios = createHealthApi({
    ring: ringConnDevice({ ...options, provider: "healthkit" }),
  }).device("ring");
  // @ts-expect-error RingConn documents skin-temperature sharing on Android only.
  ios.getTemperature({ fromTimeMs: 0, toTimeMs: 1 });
  // @ts-expect-error HealthKit has no Android token creation method.
  ios.api.beginChanges("sleep");
  const setup: RingConnSetup<"healthkit"> = { metrics: ["respiratoryRate"] };
  await ios.start(setup);
  // @ts-expect-error Publisher IDs are required rather than silently selecting all apps.
  ringConnDevice({
    bridge,
    targetUserId: "owner",
    deviceId: "phone",
    connectionId: "x",
    provider: "health-connect",
  });
}
void hints;
