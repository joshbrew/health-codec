import { createServer } from 'node:net';
export const selected = { model: 'g1', macAddress: 'WEART-G1-EXACT', handSide: 'LEFT' };
export const pro = { model: 'pro', macAddress: 'WEART-PRO-EXACT', handSide: 'RIGHT' };
export const source = { targetUserId: 'test-user', connectionId: 'test-session', deviceId: 'test-endpoint' };
export const json = (type, data, ts = 123) => JSON.stringify({ type, ts, data }) + '~';
export const status = inventory => ({ status: 'RUNNING', connectedDevices: inventory.map(({ macAddress, handSide }) => ({ macAddress, handSide })), actuationsEnabled: false, version: 'simulator' });
export const deviceStatus = d => d.model === 'g1' ? { macAddress: d.macAddress, handSide: d.handSide, batteryLevel: 77, charging: false, thimbles: [{ id: 'THUMB', connected: true, statusCode: 0, errorDesc: '' }] } : { macAddress: d.macAddress, handSide: d.handSide, signalStrength: -53, master: { batteryLevel: 88, buttonPushed: true, imuFault: false, adcFault: false }, nodes: [{ id: 'PINKY', connected: true, imuFault: false, adcFault: false, tofFault: true }] };
export async function startWeartPeer({ inventory = [selected], reports = true, middleware = status(inventory), deviceRows, initial } = {}) {
  const peers = new Set(), writes = [], server = createServer(s => {
    peers.add(s); s.on('error', () => {}); s.on('close', () => peers.delete(s));
    if (initial) s.write(initial);
    let text = '';
    s.on('data', b => {
      text += b.toString();
      while (text.includes('~')) {
        const at = text.indexOf('~'), raw = text.slice(0, at); text = text.slice(at + 1); writes.push(raw);
        const query = JSON.parse(raw);
        if (!reports) continue;
        if (query.type === 'MW_GET_STATUS' || query.type === 'WA_GET_STATUS') s.write(json(query.type === 'MW_GET_STATUS' ? 'MW_STATUS' : 'WA_STATUS', middleware));
        if (query.type === 'DEVICES_GET_STATUS') for (const [model, type] of [['g1', 'DEVICES_STATUS'], ['pro', 'WEART_TD_PRO_STATUS']]) {
          const devices = inventory.filter(d => d.model === model); if (devices.length) s.write(json(type, { devices: deviceRows ?? devices.map(deviceStatus) }));
        }
      }
    });
  });
  await new Promise((r, j) => { server.once('error', j); server.listen(0, '127.0.0.1', r); });
  return {
    writes, peers,
    options: { port: server.address().port, source, ...inventory[0], endpointRawAccess: true, readTimeoutMs: 1000, connectTimeoutMs: 2000, closeTimeoutMs: 500, discoveryTimeoutMs: 1000 },
    send(text) { for (const s of peers) s.write(text); },
    end(text = '') { for (const s of peers) s.end(text); },
    async close() { for (const s of peers) s.destroy(); await new Promise(r => server.close(r)); },
  };
}
