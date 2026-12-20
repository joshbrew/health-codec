import { createHealthApi } from 'health-codec/api';
import { weartDevice } from 'health-codec-node/weart/device';
import { connectWeartDevice, weartEndpointState, recoverWeartEndpoint } from 'health-codec-node/weart/session';
import type { WeartControlPolicy, WeartOutputReceipt, WeartGlobalReceipt } from 'health-codec-node/weart/session';
const source = { targetUserId: 'u', connectionId: 'c', deviceId: 'endpoint' };
const controls = { exclusiveEndpoint: true, output: { maxHoldMs: 1000, force: { maxAbs: [1, 1, 1] } }, globalCommands: ['StartFromClient', 'RAW_DATA_ON'] } satisfies WeartControlPolicy;
async function typed() {
  const c = await connectWeartDevice({ source, model: 'g1', macAddress: 'native-id', handSide: 'LEFT', endpointRawAccess: true, controls });
  const r: WeartOutputReceipt<'g1'> = await c.output({ holdMs: 100, commands: [{ type: 'force', point: 'THUMB', force: [0.2, 0, 0] }] });
  const ack: 'local-tcp-write-only' = r.acknowledgement;
  const physical: 'not-reported' = r.physicalConfirmation;
  void ack;void physical;
  // @ts-expect-error G1 has no ANNULAR managed output point
  c.output({ holdMs: 100, commands: [{ type: 'force', point: 'ANNULAR', force: [0, 0, 0] }] });
  // @ts-expect-error selected hand is fixed by the host,not the caller
  c.output({ holdMs: 100, commands: [{ type: 'force', point: 'THUMB', handSide: 'RIGHT', force: [0, 0, 0] }] });
  // @ts-expect-error normalized thermal level is not measured Celsius
  c.output({ holdMs: 100, commands: [{ type: 'temperature', point: 'THUMB', celsius: 30 }] });
  const global: WeartGlobalReceipt = await c.api.sendControl({ type: 'StartFromClient', tracking: 'WEART_HAND', clientType: 'health-codec-example', clientVersion: '1' });
  void global;
  // @ts-expect-error native SDK identity is never filled in implicitly
  c.api.sendControl({ type: 'StartFromClient', tracking: 'WEART_HAND' });
  const api = createHealthApi({ glove: weartDevice({ source, model: 'pro', macAddress: 'pro-id', handSide: 'RIGHT', endpointRawAccess: true, controls }) });
  const h = await api.start('glove', {});
  const output = await h.command('output', { holdMs: 100, commands: [{ type: 'force', point: 'PINKY', force: [0, 0, 0] }] });
  if (output.status === 'ok') { const cue: number = output.data.cueId;void cue; }
  await h.command('stop', {});await h.command('sendControl', { type: 'RAW_DATA_ON', ts: Date.now() });
  const close = await c.close();const q = close.quarantine;
  if (q) recoverWeartEndpoint({ quarantineId: q.id, externalResetConfirmed: true });
  // @ts-expect-error recovery requires the host's explicit external-reset assertion
  recoverWeartEndpoint({ quarantineId: 'incident' });
  const quarantined: boolean = weartEndpointState().quarantine !== null;void quarantined;
  await api.close();
}
void typed;
