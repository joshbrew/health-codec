import { connectHealthServer, healthSocketTransport } from 'health-codec/api/remote';
import { exposeHealthDevice } from 'health-codec-node/server';
import type { HealthServerContext, HealthServerRegistration } from 'health-codec-node/server';
import { weartDevice } from 'health-codec-node/weart/device';
import type { WeartDeviceClose } from 'health-codec-node/weart/session';
import type { WeartTcpError } from 'health-codec-node/weart';
const source = { targetUserId: 'u', connectionId: 'c', deviceId: 'glove' };
const g1 = weartDevice({ source, model: 'g1', macAddress: 'g1', handSide: 'LEFT', endpointRawAccess: true });
const pro = weartDevice({ source, model: 'pro', macAddress: 'pro', handSide: 'RIGHT', endpointRawAccess: true });
type HostGlove = ReturnType<typeof weartDevice<'g1'>>;
const documentedType: HostGlove = g1;void documentedType;
const registration = exposeHealthDevice(g1, {}, { commands: ['output', 'stop'], onReading(reading, context) {
  const user: string = context.targetUserId;void user;
  if (reading.status === 'ok' && 'frame' in reading.raw) { const bytes: Uint8Array = reading.raw.frame.rawBytes;void bytes; }
} });
const exact: HealthServerRegistration<typeof g1> = registration;void exact;
// @ts-expect-error native tools are host-only and cannot be remoted as commands
exposeHealthDevice(g1, {}, { commands: ['currentNative'] });
async function hints(context: HealthServerContext, token: string, error: WeartTcpError) {
  const { transport, ...attribution } = context.source('glove', 'native');
  weartDevice({ source: attribution, model: 'g1', macAddress: 'g1', handSide: 'LEFT', endpointRawAccess: true });
  const remote = await connectHealthServer<{ g1: typeof g1; pro: typeof pro }>('http://127.0.0.1:1234', { token });
  const glove = await remote.start('g1', {}), force = await glove.getForce();
  if (force.status === 'ok') { const value: number | undefined = force.data.force.points.thumb?.forceSensingRaw;void value; }
  const receipt = await glove.command('output', { holdMs: 50, commands: [{ type: 'force', point: 'THUMB', force: [0.1, 0, 0] }] });
  if (receipt.status === 'ok') { const ack: 'local-tcp-write-only' = receipt.data.acknowledgement;void ack; }
  // @ts-expect-error remote handles never expose native API or recovery
  glove.api;
  // @ts-expect-error Pro does not manufacture analog force data
  remote.device('pro').getForce();
  const close: WeartDeviceClose | undefined = error.closeResult;
  const forced: boolean | undefined = close?.transportForced;void forced;void transport;
  await remote.close();
  const socket = await connectHealthServer<{ g1: typeof g1 }>(healthSocketTransport('ws://127.0.0.1:1234/socket', { token }));await socket.close();
}
void hints;
