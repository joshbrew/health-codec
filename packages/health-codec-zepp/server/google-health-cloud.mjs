import { join } from 'node:path';
import { mkdir } from 'node:fs/promises';
import { createEncryptedStateFile } from './state-store.mjs';
import { createGoogleHealthSheetPublisher, googleHealthSheetMetrics } from '../lib/google-health-sheets.mjs';

/** Optional single-owner CLI wiring. Imports the cloud provider and SQLite only when configured. */
export async function startGoogleHealthCloud({ clientId, clientSecret, redirectUri, stateKey, directory,
  ownerId, targetUserId, metrics = ['steps', 'heart-rate', 'sleep'], historyStart, fetch }) {
  if (!clientId || !clientSecret || !ownerId || !targetUserId || !(stateKey instanceof Uint8Array) || stateKey.length !== 32) throw Error('google-health-configuration-required');
  if (!Array.isArray(metrics) || !metrics.length || metrics.some(metric => !googleHealthSheetMetrics.includes(metric)) ||
      new Set(metrics).size !== metrics.length) throw Error('invalid-google-health-metrics');
  metrics = [...metrics];
  const [{ createCloudEngine }, { createNodeCloudStore }, { createGoogleHealthProvider, googleHealthDataTypes }] = await Promise.all([
    import('health-codec/cloud'), import('health-codec/cloud/node'), import('health-codec/cloud/google-health'),
  ]);
  const scopesByMetric = Object.fromEntries(metrics.map(metric => [metric, googleHealthDataTypes[metric]?.scope]));
  const scopes = [...new Set(['https://www.googleapis.com/auth/googlehealth.profile.readonly', ...Object.values(scopesByMetric)])];
  if (scopes.includes(undefined)) throw Error('invalid-google-health-metrics');
  const provider = createGoogleHealthProvider({ clientId, clientSecret, redirectUri, scopes, dataTypes: metrics, historyStart, promptConsent: true });
  await mkdir(directory, { recursive: true });
  const store = await createNodeCloudStore({ path: join(directory, 'google-health.sqlite'), encryptionKey: stateKey });
  const auth = { principalId: ownerId, accountId: 'google-health-account' };
  const target = { id: auth.accountId, providerId: provider.id, ownerId, targetUserId, environment: 'production' };
  let engine;
  try {
    engine = createCloudEngine({ providers: [provider], store, ...(fetch ? { fetch } : {}), authorize({ principalId, target: requested }) {
      if (requested.id !== target.id || requested.providerId !== target.providerId || requested.ownerId !== ownerId ||
          requested.targetUserId !== targetUserId || principalId !== undefined && principalId !== ownerId) throw Error('google-health-account-mismatch');
    } });
    const publisher = createGoogleHealthSheetPublisher({ engine, ...auth, ownerId, targetUserId, metrics, scopesByMetric,
      store: createEncryptedStateFile(join(directory, 'google-health-sheet-cursors.bin'), stateKey) });
    const savedAccount = async () => {
      const account = await store.invoke('getAccount', { id: auth.accountId });
      if (account && (account.providerId !== target.providerId || account.ownerId !== ownerId ||
          account.targetUserId !== targetUserId || account.environment !== target.environment)) throw Error('google-health-account-mismatch');
      return account;
    };
    const repairSchedules = async account => {
      if (account?.status !== 'active') return;
      const { jobs } = await engine.status(auth);
      const existing = new Set(jobs.map(job => job.metric));
      for (const job of jobs) {
        if (!Object.hasOwn(scopesByMetric, job.metric) || !account.scopes.includes(scopesByMetric[job.metric])) {
          await store.invoke('enqueue', { accountId: account.id, generation: account.generation, metric: job.metric,
            intervalMs: null, nowMs: Date.now(), minIntervalMs: 0 });
        }
      }
      for (const metric of metrics) {
        if (account.scopes.includes(scopesByMetric[metric]) && !existing.has(metric)) {
          await engine.schedule({ ...auth, metric, everyMs: 3600000 });
        }
      }
    };
    const status = async () => {
      const saved = await savedAccount();
      const { account, jobs } = saved ? await engine.status(auth) : { account: null, jobs: [] };
      const accountState = account?.status ?? 'unlinked';
      const byMetric = new Map(jobs.map(job => [job.metric, job]));
      const acquisition = metrics.map(metric => {
        if (accountState === 'reauthorization-required') return { metric, state: 'reauthorization-required' };
        if (accountState !== 'active') return { metric, state: 'disconnected' };
        if (!account.scopes.includes(scopesByMetric[metric])) return { metric, state: 'missing-grant' };
        const job = byMetric.get(metric);
        if (!job) return { metric, state: 'unscheduled' };
        if (job.state === 'blocked') return { metric, state: 'blocked', code: job.code };
        return { metric, state: job.code ? 'retrying' : 'scheduled', dueAtMs: job.dueAtMs, code: job.code };
      });
      return { connected: accountState === 'active', accountState, metrics: [...metrics], acquisition };
    };
    await repairSchedules(await savedAccount());
    engine.start();
    return {
      publisher, status,
      async begin() {
        const previous = await savedAccount();
        if (previous?.status === 'active') throw Error('google-health-already-connected');
        return (await engine.beginAuthorization({ principalId: ownerId, target: {
          ...target, ...(previous?.providerUserId ? { providerUserId: previous.providerUserId } : {}),
        }, ...(previous ? { replaceGeneration: previous.generation } : {}) })).authorizationUrl;
      },
      async complete({ code, state }) {
        const account = await engine.completeAuthorization({ principalId: ownerId, providerId: provider.id, code, state });
        await repairSchedules(account);
      },
      async disconnect() { await engine.disconnect(auth); },
      async close() { await engine.stop(); await store.close(); },
    };
  } catch (error) {
    await engine?.stop();
    await store.close();
    throw error;
  }
}
