import { createHealthApi } from 'health-codec/api';
import { createHonorClient, honorDevice, type HonorContextFactory, type HonorHeartRate, type HonorWorkout, type HonorSleep } from 'health-codec/cloud/honor';
declare const context: HonorContextFactory;
async function hints() {
  const native = createHonorClient(context, { appId: 'host-app', secretId: 'host-only' });
  const watch = createHealthApi({ honor: honorDevice(native) }).device('honor');await watch.start();
  const q = { fromMs: 1, toMs: 2 }, hr = await watch.getHeartRate(q);
  if (hr.status === 'ok') { const row: HonorHeartRate | undefined = hr.data.heartRate.data.data.heartRateData?.[0];const bpm: number | null | undefined = row?.detail?.dynamicHeartRate;void bpm; }
  const sleep = await watch.getSleep(q);if (sleep.status === 'ok') { const row: HonorSleep | undefined = sleep.raw.data.data.sleepData?.[0];const seconds: number | string | null | undefined = row?.nightSegment?.[0]?.s;void seconds; }
  const workout = await watch.getActivity({ ...q, dataTypes: ['RECORD_RIDING'] });if (workout.status === 'ok') { const row: HonorWorkout | undefined = workout.raw.data.data.sportRecord?.[0];const power: number | null | undefined = row?.recDetail?.detailDataList?.[0]?.detailDataList?.[0]?.instantPower;void power; }
  const nativeBody = await watch.api.sampleSets({ ...q, dataTypes: ['WEIGHT'] });const unknownWeight: unknown = nativeBody.data.data.weightData;void unknownWeight;
  // @ts-expect-error Sample endpoint accepts exactly one documented type per call.
  native.sampleSets({ ...q, dataTypes: ['HEART_RATE', 'WEIGHT'] });
  // @ts-expect-error HONOR is distinct from Huawei selector strings.
  native.sampleSets({ ...q, dataTypes: ['com.huawei.instantaneous.heart_rate'] });
  // @ts-expect-error No raw PPG API is documented on this history client.
  watch.getPpg();
  // @ts-expect-error Subject is host-owned, not supplied by getter callers.
  watch.getSleep({ ...q, openId: 'other' });
  // @ts-expect-error Public samples page does not establish a native weight response schema.
  const fabricated: number = nativeBody.data.data.weightData.weight;void fabricated;
  await watch.disconnect();
}
void hints;
