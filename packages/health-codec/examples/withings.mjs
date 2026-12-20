// Entirely synthetic: actual adapter + SQLite worker, injected HTTP fixtures, no external account.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { createCloudEngine } from 'health-codec/cloud';
import { createNodeCloudStore } from 'health-codec/cloud/node';
import { createWithingsProvider, decodeWithingsRawPacket } from 'health-codec/cloud/withings';

const now = Date.UTC(2026, 9, 21, 12), secret = 'synthetic-separate-callback-secret-0123456789';
const provider = createWithingsProvider({ clientId: 'synthetic-client', clientSecret: 'synthetic-client-secret', redirectUri: 'https://fixture.invalid/callback', historyStartMs: now - 600000,
  scopes: ['user.info','user.metrics','user.activity','user.sleepevents'],
  notifications: { secret, callbackUrl: 'https://fixture.invalid/notifications', categories: [50] },
  rate: { app: [{ limit: 100, windowMs: 60000 }] }
});
const store = await createNodeCloudStore({ path: ':memory:', encryptionKey: randomBytes(32) });
let requests = 0;
const cloud = createCloudEngine({ providers: [provider], store, clock: () => now,
  authorize({ principalId, target }) { if (target.ownerId !== 'fixture-owner' || target.targetUserId !== 'fixture-participant' || principalId !== undefined && principalId !== 'fixture-owner') throw Error('denied'); },
  fetch: async (url, init) => {
    requests++; const path = new URL(url).pathname, params = new URLSearchParams(init.body);
    if (path === '/v2/oauth2') return Response.json({ status: 0, body: { userid: 12345, access_token: 'synthetic-access', refresh_token: 'synthetic-refresh', expires_in: 10800, scope: 'user.info,user.metrics,user.activity,user.sleepevents', token_type: 'Bearer' } });
    if (path === '/measure') return new Response('{"status":0,"body":{"timezone":"America/Los_Angeles","measuregrps":[{"grpid":9007199254740997,"date":1792583400,"category":1,"measures":[{"type":1,"value":70500,"unit":-3}]}],"more":0}}');
    if (path === '/v2/heart' && params.get('action') === 'list') return Response.json({ status: 0, body: { series: [{ ecg: { signalid: 77 }, timestamp: 1792583400 }], more: false } });
    if (path === '/v2/heart' && params.get('action') === 'get') return Response.json({ status: 0, body: { signal: [-12,0,12], sampling_frequency: 300, wearposition: 1 } });
    throw Error('No fixture for this request; external fetch is never called.');
  }
});
try {
  const flow = new URL((await cloud.beginAuthorization({ principalId: 'fixture-owner', target: { id: 'fixture-account', providerId: 'withings', ownerId: 'fixture-owner', targetUserId: 'fixture-participant', environment: 'production' } })).authorizationUrl);
  const account = await cloud.completeAuthorization({ principalId: 'fixture-owner', providerId: 'withings', state: flow.searchParams.get('state'), code: 'synthetic-code' });
  const auth = { principalId: 'fixture-owner', accountId: account.id };
  for (const metric of ['measurements','ecg-signals']) await cloud.enqueue({ ...auth, metric });
  assert.ok((await cloud.runDue()).every(job => job.code === 'ok'));
  await cloud.ingestWebhook('withings', { headers: { 'content-type': 'application/x-www-form-urlencoded', 'x-health-codec-withings-token': secret }, body: Buffer.from('userid=12345&appli=50&date=1792583400&deviceid=synthetic-watch') });
  const measurement = (await cloud.read({ ...auth, metric: 'measurements' })).records[0];
  const ecg = (await cloud.read({ ...auth, metric: 'ecg-signals' })).records[0];
  const event = (await cloud.read({ ...auth, metric: 'events-sleep' })).records[0];
  assert.equal(measurement.data.record.grpid, '9007199254740997'); assert.equal(ecg.data.sampling_frequency, 300); assert.equal(event.data.appli, '50');
  const decoded = decodeWithingsRawPacket({ type: 1, format_version: 2, firmware_version: 2561, hash_deviceid: 'synthetic-watch', sensor_name: 'ADXL362_RAW', data: { id: [1,2], timestamp: [1792583400,1792583400], acc_x: [500,-500], acc_y: [0,0], acc_z: [500,500] } }, { units: 'physical' });
  console.log(JSON.stringify({ mode: 'synthetic; no external traffic or real credentials', fixtureRequests: requests, verifiedUser: account.providerUserId,
    exactMeasurementId: measurement.data.record.grpid, originalMeasure: measurement.data.record.measures[0], ecg: ecg.data,
    notificationOnlyLog: event.data, accelerometer: { x: [...decoded.channels.acc_x.values], unit: decoded.channels.acc_x.unit, originalSeconds: [...decoded.timestampSeconds], nominalHz: decoded.nominalSampleRateHz } }, null, 2));
  assert.equal((await cloud.status(auth)).jobs.length, 0);
} finally { await cloud.stop(); await store.close(); }
