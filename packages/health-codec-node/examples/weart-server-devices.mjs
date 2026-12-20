import { exposeHealthDevice } from 'health-codec-node/server';
import { weartDevice } from 'health-codec-node/weart/device';
import { weartEndpointState } from 'health-codec-node/weart/session';

/** Host-only JSON configuration. Snapshot once so editing the file cannot retarget a live broker. */
export function weartServerModule(config) {
  if (!config || Object.keys(config).some(k => !['device', 'commands'].includes(k)) || !config.device || Object.hasOwn(config.device, 'source')) throw Error('Expected host-owned device configuration without source');
  const commands = config.commands ?? [];
  if (!Array.isArray(commands) || new Set(commands).size !== commands.length || commands.some(k => !['output', 'stop', 'sendControl'].includes(k))) throw Error('Invalid remote command allowlist');
  const snapshot = JSON.parse(JSON.stringify({ device: config.device, commands }));
  weartDevice({ ...snapshot.device, source: { targetUserId: 'validate', connectionId: 'validate', deviceId: 'glove' } });
  const endpoint = weartEndpointState(Object.fromEntries(['host', 'port'].filter(k => Object.hasOwn(snapshot.device, k)).map(k => [k, snapshot.device[k]]))).endpoint;
  const moduleUrl = new URL(import.meta.url);moduleUrl.searchParams.set('config', JSON.stringify(snapshot));
  return { moduleUrl, resourceKeys: { glove: `weart:${endpoint.host}/${endpoint.port}` } };
}

/** Runs inside the acquisition worker. Remote requests never supply endpoint, identity, policy or attribution. */
export function createDevices(context) {
  const config = JSON.parse(new URL(import.meta.url).searchParams.get('config'));
  if (!config) throw Error('Use weartServerModule to pin the host configuration');
  const { transport, ...source } = context.source('glove', 'native');
  return { glove: exposeHealthDevice(weartDevice({ ...config.device, source }), {}, { commands: config.commands }) };
}
