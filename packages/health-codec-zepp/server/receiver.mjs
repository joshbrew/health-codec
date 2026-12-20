import { createServer } from 'node:http';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { validateSnapshot } from '../lib/data.mjs';

/** Host-owned local receiver. Sinks are awaited before acknowledgement. */
export async function startReceiver({ port = 8789, token = randomBytes(32).toString('hex'), sink, sinkBatch, control, maxBytes = 131072, capacity = 32 } = {}) {
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 1000) throw Error('Invalid memory capacity');
  if (!Number.isInteger(maxBytes) || maxBytes < 1 || maxBytes > 1048576) throw Error('Invalid payload limit');
  if (!/^[a-f0-9]{64}$/.test(token)) throw Error('Use a 32-byte hexadecimal pairing token');
  const expected = Buffer.from(`Bearer ${token}`);
  const snapshots = [];
  let busy = false;
  const server = createServer(async (request, response) => {
    const host = request.headers.host;
    if (host !== `127.0.0.1:${server.address()?.port}`) { response.writeHead(403);response.end();return; }
    if (control && request.url !== '/snapshots') {
      try { if (await control(request, response)) return; } catch { if (!response.headersSent) { response.writeHead(500, { 'content-type': 'application/json' });response.end('{"error":"control-unavailable"}'); }return; }
    }
    const reply = (status, body) => { response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); response.end(JSON.stringify(body)); };
    if (request.method !== 'POST' || request.url !== '/snapshots') return reply(404, { error: 'not-found' });
    const actual = Buffer.from(request.headers.authorization || '');
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return reply(401, { error: 'unauthorized' });
    if (request.headers.origin) return reply(403, { error: 'browser-origin-not-allowed' });
    if (!String(request.headers['content-type'] || '').toLowerCase().startsWith('application/json')) return reply(415, { error: 'expected-json' });
    if (busy) return reply(429, { error: 'busy' });
    busy = true;
    try {
      let size = 0;
      const chunks = [];
      for await (const chunk of request) {
        size += chunk.length;
        if (size > maxBytes) { reply(413, { error: 'payload-limit' }); return; }
        chunks.push(chunk);
      }
      const input = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks)));
      const payloads = Array.isArray(input) ? input : [input];
      if (!payloads.length || payloads.length > 32) throw Error('invalid-snapshot-batch');
      const records = payloads.map(raw => Object.freeze({ source: 'zepp-os', receivedAt: Date.now(), raw: validateSnapshot(raw) }));
      let acknowledgement = { storage: 'memory' };
      const reported = request.headers['x-health-codec-phone-persisted-at'];
      const phonePersistedAtMs = typeof reported === 'string' && /^\d{1,16}$/.test(reported) && Number.isSafeInteger(Number(reported)) && Number(reported) <= 8.64e15 ? Number(reported) : undefined;
      if (sinkBatch) acknowledgement = await sinkBatch(records, { phonePersistedAtMs });
      else if (sink) for (const record of records) acknowledgement = await sink(record);
      snapshots.push(...records);
      if (snapshots.length > capacity) snapshots.splice(0, snapshots.length - capacity);
      console.log(`Zepp sample accepted (${snapshots.length}/${capacity} in memory)`);
      reply(202, { ...acknowledgement, accepted: true });
    } catch { if (!response.headersSent) reply(400, { error: 'invalid-or-unaccepted-snapshot' }); }
    finally { busy = false; }
  });
  server.requestTimeout = 10000;
  server.headersTimeout = 10000;
  server.maxConnections = 8;
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(port, '127.0.0.1', resolve); });
  return {
    url: `http://127.0.0.1:${server.address().port}/snapshots`, token,
    latest: () => snapshots.at(-1), size: () => snapshots.length,
    close: () => new Promise((resolve, reject) => { server.close(error => error ? reject(error) : resolve()); server.closeIdleConnections(); }),
  };
}
