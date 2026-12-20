import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { createServer } from 'node:net';
import { selected, status, deviceStatus, json } from './weart-device-fixture.mjs';
/** Test-only independent server thread;wire timestamps remain observable while the test/UI thread blocks. */
export async function startWeartControlPeer(config = {}) {
  const worker = new Worker(new URL(import.meta.url), { workerData: config }), writes = [], pending = new Map();let id = 0;
  const ready = new Promise((r, j) => {
    worker.on('error', j);worker.on('message', m => {
      if (m.type === 'ready') r(m.port);
      if (m.type === 'wire') writes.push(m.record);
      if (m.type === 'reply') { pending.get(m.id)?.(m.value);pending.delete(m.id); }
    });
  });
  const port = await ready;
  const request = (method, value) => new Promise(resolve => { const token = ++id;pending.set(token, resolve);worker.postMessage({ id: token, method, value }); });
  return { port, writes, options: { port, source: { targetUserId: 'u', connectionId: 'test', deviceId: 'endpoint' }, ...(config.inventory?.[0] ?? selected), endpointRawAccess: true, readTimeoutMs: 2000, closeTimeoutMs: 600 },
    set: value => request('set', value), send: value => request('send', value),
    async close() { await request('close');await worker.terminate(); },
  };
}
if (!isMainThread) {
  const state = { inventory: [selected], reports: true, resetOnOutput: false, ...workerData }, peers = new Set();
  const server = createServer(s => {
    peers.add(s);s.on('error', () => {});s.on('close', () => peers.delete(s));let text = '';
    s.on('data', b => {
      text += b.toString();
      while (text.includes('~')) {
        const at = text.indexOf('~'), command = text.slice(0, at);text = text.slice(at + 1);
        parentPort.postMessage({ type: 'wire', record: { text: command, timeMs: Date.now() } });
        const type = command.startsWith('{') ? JSON.parse(command).type : command.split(':')[0];
        if (state.resetOnOutput && ['force', 'texture', 'temperature'].includes(type)) { s.resetAndDestroy();return; }
        if (state.reports && ['MW_GET_STATUS', 'WA_GET_STATUS'].includes(type)) s.write(json(type === 'MW_GET_STATUS' ? 'MW_STATUS' : 'WA_STATUS', { ...status(state.inventory), actuationsEnabled: true, ...state.middleware }));
        if (state.reports && type === 'DEVICES_GET_STATUS') for (const [model, id] of [['g1', 'DEVICES_STATUS'], ['pro', 'WEART_TD_PRO_STATUS']]) {
          const entries = state.inventory.filter(d => d.model === model);if (entries.length) s.write(json(id, { devices: state.deviceRows ?? entries.map(deviceStatus) }));
        }
      }
    });
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));parentPort.postMessage({ type: 'ready', port: server.address().port });
  parentPort.on('message', async m => {
    if (m.method === 'set') Object.assign(state, m.value);
    if (m.method === 'send') for (const s of peers) s.write(m.value);
    if (m.method === 'close') { for (const s of peers) s.destroy();await new Promise(r => server.close(r)); }
    parentPort.postMessage({ type: 'reply', id: m.id, value: true });
  });
}
