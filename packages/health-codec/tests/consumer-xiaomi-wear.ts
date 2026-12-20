import { createHealthApi } from 'health-codec/api';
import { createWearClient, type WearBridge, type WearBatch } from 'health-codec/local/wear';
import { wearDevice } from 'health-codec/local/wear/device';
declare const bridge: WearBridge;
async function hints() {
  const client = createWearClient(bridge), definition = wearDevice(client, { accelerometer: ['android.accelerometer'] } as const);
  const watch = createHealthApi({ watch: definition }).device('watch');
  await watch.start({ nodeId: 'selected-watch', streams: ['android.accelerometer'], source: { targetUserId: 'owner', connectionId: 'session', deviceId: 'selected-watch', transport: 'wear-data-layer' } });
  const r = await watch.getAccelerometer();if (r.status === 'ok') { const raw: WearBatch = r.raw;const tick: bigint = raw.timestamps[0];const values: Float64Array = raw.channels[0].values;void tick;void values; }
  const native = watch.api.connection();const same: WearBatch | null = await native.read();void same;
  await watch.disconnect();const discarded: number | undefined = watch.api.lastCloseResult?.discardedQueuedSamples;void discarded;
  // @ts-expect-error A selected accelerometer route does not promise raw PPG.
  watch.getPpg();
  // @ts-expect-error Native time stays bigint,not a rounded JavaScript number.
  if (r.status === 'ok') { const rounded: number = r.raw.timestamps[0];void rounded; }
}
void hints;
