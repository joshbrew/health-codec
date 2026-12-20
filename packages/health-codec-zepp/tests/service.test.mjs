import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, dirname, basename } from 'node:path';
import { randomBytes } from 'node:crypto';
import { startHostedService } from '../server/service.mjs';
import { driveFixture, snapshot } from './drive-fixture.mjs';
import { createEncryptedStateFile } from '../server/state-store.mjs';
import { acquireDirectoryLock } from '../server/directory-lock.mjs';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';

test('hosted ingress isolates upload, reviewer and browser control; encrypted state and lease survive restart', async () => {
  const dataDirectory = await mkdtemp(join(tmpdir(), 'health-codec-service-')), stateKey = randomBytes(32), reviewerToken = 'b'.repeat(64);
  const fixture = driveFixture();let service, policyAllowed = true;
  const events = new Map();
  const options = { dataDirectory, stateKey, port: 0, ingressPort: 0, reviewerToken,
    calendar: { authorize: ({ principal, ownerId }) => policyAllowed && (principal === ownerId || principal === 'service-reviewer') },
    session: { configured: true, profile: () => ({ sub: 'synthetic' }), accessToken: () => 'synthetic' },
    request: async input => {
      if (!input.url.includes('/calendar/v3/')) return fixture.request(input);
      if (input.url.includes('/calendarList/')) return { data: { accessRole: 'owner' } };
      const id = new URL(input.url).pathname.split('/').at(-1), body = input.body && JSON.parse(input.body);
      if (!body) { if (!events.has(id)) throw Object.assign(Error('missing'), { status: 404 });return { data: events.get(id) }; }
      const key = body.id ?? id;events.set(key, { ...events.get(key), ...body });return { data: events.get(key) };
    } };
  try {
    service = await startHostedService(options);
    await assert.rejects(startHostedService(options), /harvest-directory-lease-unavailable/);
    const root = await fetch(service.host.dashboardUrl), cookie = root.headers.get('set-cookie').split(';')[0];await root.text();
    const status = await service.host.status();
    const response = await fetch(service.host.dashboardUrl + '/api/dataset', { method: 'POST', headers: { cookie, origin: service.host.dashboardUrl, 'x-health-codec-csrf': status.csrf, 'content-type': 'application/json' }, body: '{}' });
    assert.equal(response.status, 200);
    const base = service.ingressUrl.replace(/\/snapshots$/, '');
    const post = (path, token, body) => fetch(base + path, { method: 'POST', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' }, body: JSON.stringify(body) });
    assert.equal((await post('/snapshots', service.host.token, snapshot())).status, 202);
    assert.equal((await post('/snapshots', reviewerToken, snapshot())).status, 401);
    assert.equal((await post('/notices', service.host.token, { id: 'review', title: 'Review' })).status, 403);
    assert.equal((await fetch(base + '/api/status')).status, 404);
    const health = await (await fetch(base + '/healthz')).json();assert.deepEqual(health, { ok: true });
    policyAllowed = false;
    assert.equal((await post('/notices', reviewerToken, { id: 'denied', title: 'Review' })).status, 403);
    await assert.rejects(service.host.notify({ id: 'denied', title: 'Review' }, service.host.ownerId), /notification-not-authorized/);
    assert.equal(events.size, 0);policyAllowed = true;
    assert.equal((await post('/notices', reviewerToken, { id: 'review', title: 'Review' })).status, 202);
    assert.equal((await service.host.flushCalendar()).delivered, 1);assert.equal(events.size, 1);
    assert.equal((await post('/notices/acknowledge', reviewerToken, { id: 'review' })).status, 202);
    await service.host.flushCalendar();assert.deepEqual([...events.values()][0].reminders.overrides, []);
    const oldToken = service.host.token;await service.close();service = await startHostedService(options);
    assert.equal(service.host.token, oldToken);assert.equal((await service.host.status()).freshness.received, 1);
    const saved = await createEncryptedStateFile(join(dataDirectory, 'calendar.bin'), stateKey).load();assert.equal(saved.rows[0].state, 'acknowledged');
  } finally {
    await service?.close();const target = resolve(dataDirectory);assert.equal(dirname(target), resolve(tmpdir()));assert.ok(basename(target).startsWith('health-codec-service-'));await rm(target, { recursive: true, force: true });
  }
});

test('actual CLI initializes once without printing keys and checkpoints a redacted soak report before process death', { timeout: 15000 }, async () => {
  const directory = await mkdtemp(join(tmpdir(), 'health-codec-service-cli-'));
  const cli = fileURLToPath(new URL('../server/service-cli.mjs', import.meta.url));let child;
  const run = async args => {
    const processRun = spawn(process.execPath, args, { env: { ...process.env, HC_DATA_DIRECTORY: directory }, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
    let output = '';processRun.stdout.on('data', data => { output += data; });processRun.stderr.on('data', data => { output += data; });
    const [code] = await once(processRun, 'exit');return { code, output };
  };
  try {
    const init = await run([cli, 'init']);assert.equal(init.code, 0);
    const envPath = join(directory, 'service.env'), environment = await readFile(envPath, 'utf8'), secret = /HC_STORE_KEY=([^\r\n]+)/.exec(environment)[1];
    assert.equal(Buffer.from(secret, 'base64').length, 32);assert.equal(init.output.includes(secret), false);
    assert.equal((await run([cli, 'init'])).code, 1);assert.equal(await readFile(envPath, 'utf8'), environment);
    child = spawn(process.execPath, ['--env-file=' + envPath, cli, 'soak'], { env: { ...process.env, HC_DATA_DIRECTORY: directory, HC_CONTROL_PORT: '0', HC_INGRESS_PORT: '0', HC_SOAK_HOURS: '1', HC_GOOGLE_CALENDAR: 'false' }, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
    child.stdout.resume();child.stderr.resume();let reportText;
    const deadline = Date.now() + 5000;
    while (Date.now() < deadline) {
      try { reportText = await readFile(join(directory, 'soak-report.json'), 'utf8');break; } catch { await new Promise(resolve => setTimeout(resolve, 20)); }
    }
    assert.ok(reportText);const report = JSON.parse(reportText);assert.equal(report.samples, 1);assert.equal(report.schema, 'health-codec.harvest.soak.v1');
    assert.equal(reportText.includes(secret), false);assert.doesNotMatch(reportText, /csrf|access_token|refresh_token/);
    const exited = once(child, 'exit');child.kill('SIGKILL');await exited;
    const unlock = await acquireDirectoryLock(directory);await unlock();assert.equal(await readFile(join(directory, 'soak-report.json'), 'utf8'), reportText);
  } finally {
    if (child && child.exitCode === null && child.signalCode === null) { const exited = once(child, 'exit');child.kill('SIGKILL');await exited; }
    const target = resolve(directory);assert.equal(dirname(target), resolve(tmpdir()));assert.ok(basename(target).startsWith('health-codec-service-cli-'));await rm(target, { recursive: true, force: true });
  }
});

test('process termination releases the directory lease without deleting a stale lock file', { timeout: 10000 }, async () => {
  const directory = await mkdtemp(join(tmpdir(), 'health-codec-service-crash-'));
  const source = `import { acquireDirectoryLock } from ${JSON.stringify(new URL('../server/directory-lock.mjs', import.meta.url).href)};await acquireDirectoryLock(${JSON.stringify(directory)});console.log('ready');`;
  const child = spawn(process.execPath, ['--input-type=module', '-e', source], { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
  let unlock;
  try {
    await new Promise((resolve, reject) => { child.stdout.once('data', resolve);child.once('error', reject);child.once('exit', () => reject(Error('lease child exited before ready'))); });
    await assert.rejects(acquireDirectoryLock(directory), /harvest-directory-lease-unavailable/);
    const exited = once(child, 'exit');child.kill('SIGKILL');await exited;
    unlock = await acquireDirectoryLock(directory);await unlock();
  } finally {
    if (child.exitCode === null && child.signalCode === null) { const exited = once(child, 'exit');child.kill('SIGKILL');await exited; }
    await unlock?.();const target = resolve(directory);assert.equal(dirname(target), resolve(tmpdir()));assert.ok(basename(target).startsWith('health-codec-service-crash-'));await rm(target, { recursive: true, force: true });
  }
});
