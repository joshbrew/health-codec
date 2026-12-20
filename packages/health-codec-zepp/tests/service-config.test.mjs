import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { resolve, dirname, basename, join } from 'node:path';
import { tmpdir } from 'node:os';
import { readServiceConfiguration, inspectServiceConfiguration } from '../server/service-config.mjs';
import { createEncryptedStateFile } from '../server/state-store.mjs';
import { createCalendarDelivery } from '../lib/calendar-delivery.mjs';

const environment = { HC_STORE_KEY: Buffer.alloc(32, 1).toString('base64') };
test('configuration rejects invalid combinations before a host can write or listen', () => {
  for (const invalid of [
    { HC_CONTROL_PORT: '8790' }, { HC_CONTROL_PORT: '65536' }, { HC_SOAK_HOURS: '0' }, { HC_SOAK_HOURS: '721' },
    { HC_GOOGLE_CALENDAR: 'yes' }, { HC_EXPECTED_CAPTURE_SECONDS: '60.5' }, { HC_EXPECTED_CAPTURE_SECONDS: '600', HC_STALE_AFTER_SECONDS: '300' },
    { HC_FRESHNESS_NOTIFICATIONS: 'true' }, { HC_REVIEWER_TOKEN: 'b'.repeat(64) },
    { HC_GOOGLE_CLIENT_ID: 'synthetic-client' }, { HC_GOOGLE_CLIENT_ID: 'synthetic-client', HC_GOOGLE_CLIENT_SECRET: 'synthetic-secret', HC_CONTROL_PORT: '0' },
  ]) assert.throws(() => readServiceConfiguration({ ...environment, ...invalid }));
  const { options, soakDurationMs } = readServiceConfiguration(environment);assert.equal(options.expectedIntervalMs, 60000);assert.equal(soakDurationMs, 72 * 3600000);
});

test('doctor identifies unverified Calendar work without replacing it or inferring its principal', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'health-codec-doctor-'));
  try {
    const configuration = readServiceConfiguration({ ...environment, HC_DATA_DIRECTORY: directory, HC_GOOGLE_CALENDAR: 'true' });
    const store = name => createEncryptedStateFile(join(directory, name + '.bin'), configuration.options.stateKey);
    await store('settings').save({ ownerPermissionId: 'owner' });
    const calendarStore = store('calendar'), queue = createCalendarDelivery({ ownerId: 'owner', store: calendarStore, getAccessToken: () => 'unused', verifyAccount: () => 'owner' });
    await queue.enqueue({ id: 'one', title: 'Private title' }, 'owner');queue.close();const old = await calendarStore.load();delete old.rows[0].principal;await calendarStore.save(old);
    const bytes = await readFile(join(directory, 'calendar.bin')), diagnosis = await inspectServiceConfiguration(configuration);
    assert.equal(diagnosis.calendarState.state, 'needs-review');assert.doesNotMatch(JSON.stringify(diagnosis), /Private title/);
    assert.deepEqual(await readFile(join(directory, 'calendar.bin')), bytes);
  } finally {
    const target = resolve(directory);assert.equal(dirname(target), resolve(tmpdir()));assert.ok(basename(target).startsWith('health-codec-doctor-'));await rm(target, { recursive: true, force: true });
  }
});

test('doctor checks the saved-state key and reports actionable setup issues without identities or credentials', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'health-codec-doctor-'));
  try {
    const configuration = readServiceConfiguration({ ...environment, HC_DATA_DIRECTORY: directory });
    const store = name => createEncryptedStateFile(join(directory, name + '.bin'), configuration.options.stateKey);
    await store('settings').save({ token: 'must-not-appear', ownerPermissionId: 'must-not-appear', dataset: {}, spreadsheetId: 'must-not-appear', sheetsEnabled: true });
    await store('google-session').save({ profile: { email: 'must-not-appear' }, credentials: { refresh_token: 'must-not-appear' } });
    const diagnosis = await inspectServiceConfiguration(configuration);assert.equal(diagnosis.oauth.savedGrant, true);assert.equal(diagnosis.archiveCreated, true);
    assert.equal(diagnosis.sheetsEnabled, true);assert.equal(diagnosis.readyForOwnerSetup, false);assert.doesNotMatch(JSON.stringify(diagnosis), /must-not-appear/);
    const bytes = await readFile(join(directory, 'settings.bin'));
    await assert.rejects(inspectServiceConfiguration(readServiceConfiguration({ HC_DATA_DIRECTORY: directory, HC_STORE_KEY: Buffer.alloc(32, 2).toString('base64') })), /state-unavailable/);
    assert.deepEqual(await readFile(join(directory, 'settings.bin')), bytes);
  } finally {
    const target = resolve(directory);assert.equal(dirname(target), resolve(tmpdir()));assert.ok(basename(target).startsWith('health-codec-doctor-'));await rm(target, { recursive: true, force: true });
  }
});
