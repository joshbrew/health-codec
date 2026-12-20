import { createHealthApi } from 'health-codec/api';
import { xiaomiHealthDevice } from 'health-codec/local/xiaomi';
import type { NativeHealthBridge, HealthHistoryPage } from 'health-codec/local/health';
declare const bridge: NativeHealthBridge;
async function hints() {
  const options = { bridge, targetUserId: 'owner', deviceId: 'phone-store', connectionId: 'sync', originAppIds: ['observed.publisher'] };
  const android = createHealthApi({ band: xiaomiHealthDevice({ ...options, provider: 'health-connect', records: { sleep: 'sleep', heartRate: 'heartRate', steps: 'steps', hrv: 'hrvRmssd', temperature: 'skinTemperature' } }) }).device('band');
  await android.start({ metrics: ['sleep', 'hrvRmssd', 'skinTemperature'] });
  const q = { fromTimeMs: 0, toTimeMs: 1000 }, sleep = await android.getSleep(q);
  if (sleep.status === 'ok') { const page: HealthHistoryPage<'sleep'> = sleep.data.sleep;for (const c of page.changes) if (c.type === 'upsert') { const stage: number | undefined = c.record.stages[0]?.nativeStage;void stage; } }
  const skin = await android.getTemperature(q);
  if (skin.status === 'ok') for (const c of skin.raw.changes) if (c.type === 'upsert') {
    const deltas: Float64Array = c.record.deltasCelsius;void deltas;
    // @ts-expect-error Skin delta series is not a scalar core temperature.
    c.record.value;
  }
  const hrv = await android.getHrv(q);if (hrv.status === 'ok') { const page: HealthHistoryPage<'hrvRmssd'> = hrv.raw;void page; }
  await android.api.beginChanges('steps');
  // @ts-expect-error No unconfigured oxygen getter is generated.
  android.getOxygenSaturation(q);
  // @ts-expect-error No raw PPG route is inferred.
  android.getPpg(q);
  // @ts-expect-error Start cannot expand configured native types.
  android.start({ metrics: ['bodyMass'] });
  const ios = createHealthApi({ band: xiaomiHealthDevice({ ...options, provider: 'healthkit', records: { hrv: 'hrvSdnn', activity: 'exercise' } }) }).device('band');
  const iosHrv = await ios.getHrv(q);if (iosHrv.status === 'ok') { const page: HealthHistoryPage<'hrvSdnn'> = iosHrv.raw;void page; }
  // @ts-expect-error Android change-token constructor is absent on HealthKit.
  ios.api.beginChanges('sleep');
  // @ts-expect-error No empty implicit mapping.
  xiaomiHealthDevice({ ...options, provider: 'healthkit', records: {} });
  // @ts-expect-error SDNN is not RMSSD.
  xiaomiHealthDevice({ ...options, provider: 'health-connect', records: { hrv: 'hrvSdnn' } });
  // @ts-expect-error HealthKit has no Android skin record.
  xiaomiHealthDevice({ ...options, provider: 'healthkit', records: { temperature: 'skinTemperature' } });
  // @ts-expect-error Unsupported mapped keys are rejected.
  xiaomiHealthDevice({ ...options, provider: 'healthkit', records: { sleep: 'sleep', ppg: 'heartRate' } });
}
void hints;
