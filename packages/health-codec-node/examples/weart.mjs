/** Run against your already authorized local WEART Middleware/WEART App.
 * No feed/start/output command is sent. Another authorized owner must enable telemetry.
 * node examples/weart.mjs [IP-literal] [port]
 */
import { connectWeartTcp } from 'health-codec-node/weart';
const life = new AbortController();
process.once('SIGINT', () => life.abort());
const tcp = await connectWeartTcp({
  host: process.argv[2] ?? '127.0.0.1', port: Number(process.argv[3] ?? 13031),
  source: { targetUserId: 'local-user', connectionId: 'weart-demo', deviceId: 'local-weart-endpoint' },
  signal: life.signal,
});
try {
  await tcp.sendQuery({ type: 'DEVICES_GET_STATUS', ts: Date.now() });
  for await (const batch of tcp) {
    for (const frame of batch.frames) console.log(frame.rawText);
  }
} catch (e) {
  if (e.code !== 'aborted') throw e;
} finally {
  console.error(await tcp.close());
}
