import { resolve, join } from 'node:path';
import { timingSafeEqual } from 'node:crypto';
import { startGoogleHost } from './google-host.mjs';
import { startReceiver } from './receiver.mjs';
import { createEncryptedStateFile } from './state-store.mjs';
import { acquireDirectoryLock } from './directory-lock.mjs';

const equal = (a, b) => { const x = Buffer.from(String(a ?? '')), y = Buffer.from(String(b ?? ''));return x.length === y.length && timingSafeEqual(x, y); };
const readBody = async request => { const chunks = [];let size = 0;for await (const chunk of request) { size += chunk.length;if (size > 8192) throw Error('notice-limit');chunks.push(chunk); }return JSON.parse(Buffer.concat(chunks).toString('utf8')); };

/** Persistent single-owner service. Put a TLS reverse proxy in front of the separate ingress listener only. */
export async function startHostedService({ stateKey, dataDirectory, ingressPort = 8790, reviewerToken, freshnessNotifications = false, onMonitorError = () => {}, ...options }) {
  if (!(stateKey instanceof Uint8Array) || stateKey.length !== 32 || !dataDirectory) throw Error('durable-service-configuration-required');
  if (reviewerToken !== undefined && !/^[a-f0-9]{64}$/.test(reviewerToken)) throw Error('invalid-reviewer-capability');
  if ((reviewerToken || freshnessNotifications) && !options.calendar) throw Error('notifications-require-calendar');
  const directory = resolve(dataDirectory), unlock = await acquireDirectoryLock(directory);
  let host, ingress, monitor, monitorWork, closing;
  try {
    const configuredCalendar = options.calendar;
    host = await startGoogleHost({ ...options, stateKey, dataDirectory: directory,
      ...(configuredCalendar ? { calendar: { ...configuredCalendar, authorize: configuredCalendar.authorize ?? (context => context.principal === context.ownerId ||
        context.principal === 'service-reviewer' && !!reviewerToken) } } : {}) });
    if (reviewerToken && equal(reviewerToken, host.token)) throw Error('reviewer-capability-must-be-separate');
    const reply = (response, status, body) => { response.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' });response.end(JSON.stringify(body)); };
    ingress = await startReceiver({ port: ingressPort, token: host.token,
      sinkBatch: (records, context) => host.acceptSnapshots(records.map(record => record.raw), context),
      control: async (request, response) => {
        if (request.method === 'GET' && request.url === '/healthz') { reply(response, 200, { ok: true });return true; }
        if (!['/notices', '/notices/cancel', '/notices/acknowledge'].includes(request.url)) { reply(response, 404, { error: 'not-found' });return true; }
        if (request.method !== 'POST' || request.headers.origin || !reviewerToken || !equal(request.headers.authorization, 'Bearer ' + reviewerToken)) { reply(response, 403, { error: 'notification-not-authorized' });return true; }
        if (!String(request.headers['content-type'] ?? '').toLowerCase().startsWith('application/json')) { reply(response, 415, { error: 'expected-json' });return true; }
        try {
          const body = await readBody(request);
          const result = request.url === '/notices' ? await host.notify(body, 'service-reviewer') : request.url === '/notices/cancel' ?
            await host.cancelNotice(body.id, 'service-reviewer') : await host.acknowledgeNotice(body.id, 'service-reviewer');
          reply(response, 202, result);
        } catch (error) { reply(response, error.code === 'notification-not-authorized' ? 403 : error.message === 'busy' ? 409 : 400, { error: error.code ?? 'notification-not-completed' }); }
        return true;
      },
    });
    if (freshnessNotifications && configuredCalendar) {
      const monitorStore = createEncryptedStateFile(join(directory, 'freshness-monitor.bin'), stateKey);
      let checking = false;
      monitor = setInterval(() => {
        if (checking || closing) return;checking = true;
        monitorWork = (async () => {
          const status = await host.status();if (!status.connected) return;
          let state = await monitorStore.load() ?? { phase: 'idle' };
          if (!['idle', 'pending', 'active', 'cancelling'].includes(state.phase)) throw Error('invalid-monitor-state');
          if (status.freshness.state === 'stale' && state.phase === 'idle') {
            state = { phase: 'pending', startsAt: new Date(Date.now() + 120000).toISOString() };await monitorStore.save(state);
          }
          if (status.freshness.state === 'stale' && state.phase === 'pending') {
            await host.notify({ id: 'harvest-freshness', title: 'Wearable sync needs attention', detail: 'New watch readings have not arrived within the configured interval. Open Task Manager or check the companion connection.', startsAt: state.startsAt }, host.ownerId);
            await monitorStore.save({ ...state, phase: 'active' });
          } else if ((status.freshness.state === 'fresh' && state.phase !== 'idle') || state.phase === 'cancelling') {
            await monitorStore.save({ phase: 'cancelling' });await host.cancelNotice('harvest-freshness', host.ownerId);await monitorStore.save({ phase: 'idle' });
          }
        })().catch(() => { try { onMonitorError('freshness-monitor-paused'); } catch {} }).finally(() => { checking = false; });
      }, 60000);monitor.unref?.();
    }
    return { host, ingressUrl: ingress.url,
      close() {
        if (!closing) closing = (async () => {
          clearInterval(monitor);
          const results = await Promise.allSettled([ingress.close(), host.close(), monitorWork]);await unlock();
          for (const result of results) if (result.status === 'rejected') throw result.reason;
        })();
        return closing;
      } };
  } catch (error) { clearInterval(monitor);await ingress?.close().catch(() => {});await host?.close().catch(() => {});await unlock();throw error; }
}
