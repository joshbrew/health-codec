import { createHealthApi } from 'health-codec/api';
import { weartDevice } from 'health-codec-node/weart/device';
import { connectWeartDevice } from 'health-codec-node/weart/session';
import type { WeartDeviceConnection, WeartDeviceClose } from 'health-codec-node/weart/session';
const source = { targetUserId: 'u', connectionId: 'c', deviceId: 'endpoint' };
const g1 = weartDevice({ source, model: 'g1', macAddress: 'exact-native-id', handSide: 'LEFT', endpointRawAccess: true });
const pro = weartDevice({ source, model: 'pro', macAddress: 'exact-native-pro-id', handSide: 'RIGHT', endpointRawAccess: true,
  onRecord(record, connection) {
    const model: 'pro' = connection.selected.model;
    const bytes: Uint8Array = record.frame.rawBytes;
    void model; void bytes;
  },
});
// @ts-expect-error Pro exposes no fabricated G1 analog force getter
pro.getForce;
// @ts-expect-error Pro exposes no fabricated G1 temperature stream
pro.streams.temperature;
// @ts-expect-error endpoint raw access must be explicitly granted
weartDevice({ source, model: 'g1', macAddress: 'a', handSide: 'LEFT' });
async function hints() {
  const api = createHealthApi({ g1, pro }), hand = await api.start('g1', {});
  const force = await hand.getForce({ afterSequence: 10, timeoutMs: 1000 });
  if (force.status === 'ok') {
    const raw: number | undefined = force.data.force.points.thumb?.forceSensingRaw;
    const model: 'g1' = force.raw.selected.model;
    void raw; void model;
  }
  const proHand = await api.start('pro', { middlewareReady: true });
  const native = await proHand.api.currentNative('WEART_TD_PRO_STATUS');
  const button: boolean | undefined = native.frame.message.data.devices?.[0]?.master?.buttonPushed;
  void button;
  const query = await proHand.api.connection().api.currentNative('MW_GET_STATUS');
  const type: 'MW_GET_STATUS' = query.frame.message.type;
  const ts: number = query.frame.message.ts;
  void type; void ts;
  for await (const reading of hand.stream('activity')) if (reading.status === 'ok') {
    const byte: number = reading.data.activity.index;
    const original: string = reading.raw.frame.rawText;
    void byte; void original;
    break;
  }
  const c: WeartDeviceConnection<'pro'> = await connectWeartDevice({ source, model: 'pro', macAddress: 'a', handSide: 'RIGHT', endpointRawAccess: true });
  const axes = await c.current('accelerometer');
  const z: number | undefined = axes.data.points.pinky?.z;
  void z;
  // @ts-expect-error a Pro common session has no analog force metric
  c.current('force');
  // @ts-expect-error fixed native vocabulary,not an invented query alias
  c.api.currentNative('GET_STATUS');
  const close: WeartDeviceClose = await c.close();
  void close;
  await api.close();
}
void hints;
