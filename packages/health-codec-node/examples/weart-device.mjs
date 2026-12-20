/** node examples/weart-device.mjs <g1|pro> <exact-MAC> <LEFT|RIGHT> [IP] [port]
 * Requires your authorized Middleware/WEART App and already enabled native feeds.
 * Reads/status queries only;no calibration,feed switch or actuator operation.
 */
import { createHealthApi } from 'health-codec/api';
import { weartDevice } from 'health-codec-node/weart/device';
const [model, macAddress, handSide, host = '127.0.0.1', port = '13031'] = process.argv.slice(2);
if (!model || !macAddress || !handSide) throw Error('Usage:weart-device.mjs <g1|pro> <exact-MAC> <LEFT|RIGHT> [IP] [port]');
const life = new AbortController();process.once('SIGINT', () => life.abort());
const api = createHealthApi({ glove: weartDevice({ model, macAddress, handSide, host, port: Number(port), signal: life.signal, endpointRawAccess: true,
  source: { targetUserId: 'local-demo-user', connectionId: 'weart-common-demo', deviceId: 'local-weart-endpoint' },
}) });
try {
  const glove = await api.start('glove', {});
  console.log((await glove.getProfile()).data);
  for await (const record of glove.stream('events')) {
    if (record.status === 'ok') console.log(JSON.stringify(record.data.events));
    else console.error(record.status);
  }
} finally { await api.close(); }
