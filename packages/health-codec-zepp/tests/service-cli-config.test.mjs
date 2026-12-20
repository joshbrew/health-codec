import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, readFile, readdir } from 'node:fs/promises';
import { resolve, dirname, basename, join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { createEncryptedStateFile } from '../server/state-store.mjs';
const cli = fileURLToPath(new URL('../server/service-cli.mjs', import.meta.url));
async function run(args, cwd, overrides = {}) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('HC_')));
  const child = spawn(process.execPath, [cli, ...args], { cwd, env: { ...env, ...overrides }, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
  let stdout = '', stderr = '';child.stdout.on('data', data => { stdout += data; });child.stderr.on('data', data => { stderr += data; });
  const [code] = await once(child, 'close');return { code, stdout, stderr };
}
async function withDirectory(work) {
  const directory = await mkdtemp(join(tmpdir(), 'health-codec-cli-config-'));
  try { await work(directory); }
  finally { const target = resolve(directory);assert.equal(dirname(target), resolve(tmpdir()));assert.ok(basename(target).startsWith('health-codec-cli-config-'));await rm(target, { recursive: true, force: true }); }
}

test('CLI help needs no key or configuration and creates no state', () => withDirectory(async directory => {
  const result = await run(['--help'], directory);assert.equal(result.code, 0);assert.match(result.stdout, /doctor/);assert.deepEqual(await readdir(directory), []);
}));

test('custom configuration loads from paths with spaces, respects environment overrides and refuses a replacement key over saved state', () => withDirectory(async directory => {
  const folder = join(directory, 'private configuration'), path = join(folder, 'service.env');
  assert.equal((await run(['init', '--config', path], directory)).code, 0);
  const original = await readFile(path, 'utf8'), key = Buffer.from(/HC_STORE_KEY=([^\r\n]+)/.exec(original)[1], 'base64');
  const doctor = await run(['doctor', '--config', path], directory, { HC_GOOGLE_CALENDAR: 'true', HC_FRESHNESS_NOTIFICATIONS: 'true' });
  assert.equal(doctor.code, 0);const diagnosis = JSON.parse(doctor.stdout);assert.equal(diagnosis.dataDirectory, folder);assert.equal(diagnosis.calendarEnabled, true);
  assert.equal(diagnosis.freshnessNotifications, true);assert.equal(doctor.stdout.includes(key.toString('base64')), false);assert.deepEqual(await readdir(folder), ['service.env']);
  await createEncryptedStateFile(join(folder, 'settings.bin'), key).save({ token: 'synthetic' });const saved = await readFile(join(folder, 'settings.bin'));
  const refused = await run(['init', '--config', join(folder, 'replacement.env')], directory);assert.equal(refused.code, 1);assert.match(refused.stderr, /original configuration/);
  assert.deepEqual(await readFile(join(folder, 'settings.bin')), saved);assert.equal(await readFile(path, 'utf8'), original);
}));

test('invalid soak/boolean settings fail before service startup and state writes', () => withDirectory(async directory => {
  for (const invalid of [{ HC_SOAK_HOURS: '0' }, { HC_GOOGLE_CALENDAR: 'yes' }]) {
    const result = await run(['start'], directory, { HC_DATA_DIRECTORY: directory, HC_STORE_KEY: Buffer.alloc(32, 1).toString('base64'), ...invalid });
    assert.equal(result.code, 1);assert.match(result.stderr, /Invalid HC_/);assert.deepEqual(await readdir(directory), []);
  }
}));
