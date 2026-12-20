import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { stat } from 'node:fs/promises';
import { isAbsolute } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { createHealthApi } from 'health-codec/api';
import { createFhirClient, fhirDevice } from 'health-codec/clinical/fhir';

const [java, jar, extra] = process.argv.slice(2);
if (extra || !java || !jar || !isAbsolute(java) || !isAbsolute(jar)) {
  throw Error('Usage: node examples/fhir-hapi-preflight.mjs <absolute Java executable> <absolute HAPI CLI jar>');
}
await Promise.all([java, jar].map(async path => assert.ok((await stat(path)).isFile(), 'Expected a regular file')));
const fixture = fileURLToPath(new URL('./fhir-hapi-fixture.java', import.meta.url));
const child = spawn(java, ['-Xmx384m', '-cp', jar, fixture], {
  windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'],
});
child.stdin.on('error', () => {});
let logs = '';
const remember = line => { logs = (logs + line + '\n').slice(-6000); };
child.stderr.on('data', remember);
const lines = createInterface({ input: child.stdout });
lines.on('line', remember);
const exited = once(child, 'close');
void exited.catch(() => {});
let timer, client, device, report;
try {
  const port = await Promise.race([
    new Promise(resolve => lines.on('line', line => {
      const port = /^FHIR_PREFLIGHT_PORT (\d+)$/.exec(line)?.[1];
      if (port) resolve(Number(port));
    })),
    exited.then(([code]) => { throw Error('HAPI exited during startup (' + code + ')'); }),
    new Promise((_, reject) => { timer = setTimeout(() => reject(Error('HAPI startup timed out')), 25000); }),
  ]);
  clearTimeout(timer);
  const baseUrl = `http://127.0.0.1:${port}/fhir/`;
  client = createFhirClient({ baseUrl, allowHttpLoopback: true });
  const capabilities = await client.capabilities();
  assert.equal(capabilities.data.fhirVersion, '4.0.1');
  assert.match(capabilities.data.software?.name ?? '', /HAPI/i);
  const query = { patient: 'synthetic-patient', code: 'http://loinc.org|8867-4', _count: 1 };
  const ids = [];
  let pages = 0;
  for await (const page of client.searchPages('Observation', query, { maxPages: 2 })) {
    assert.equal(page.matches.length, 1);
    assert.strictEqual(page.data, page.raw);
    ids.push(page.matches[0].id);
    pages++;
  }
  assert.deepEqual(ids, ['reading-1', 'reading-2']);
  assert.deepEqual((await client.search('Observation', { ...query, patient: 'other-patient' })).matches, []);
  const current = await client.read('Observation', 'reading-1');
  const previous = await client.vread('Observation', 'reading-1', '1');
  assert.deepEqual([current.data.valueQuantity.value, previous.data.valueQuantity.value], [72, 70]);
  assert.equal(current.etag, 'W/"2"');
  const history = await client.history('Observation', 'reading-1');
  assert.deepEqual(history.data.entry.map(entry => entry.resource.valueQuantity.value), [72, 70]);
  await assert.rejects(client.read('Patient', 'other-patient'), error =>
    error.status === 404 && error.outcome?.resourceType === 'OperationOutcome');
  device = createHealthApi({ fixture: fhirDevice(client, { patientId: query.patient,
    metrics: { heartRate: { code: query.code } } }) }).device('fixture');
  assert.equal((await device.setup({ source: { targetUserId: 'synthetic-user', connectionId: 'hapi-fixture',
    deviceId: 'r4-fixture', transport: 'fhir' } })).status, 'ready');
  const profile = await device.getProfile();
  assert.equal(profile.status, 'ok');
  assert.equal(profile.data.profile.id, query.patient);
  const result = await device.getHeartRate({ count: 1 });
  assert.equal(result.status, 'ok');
  assert.equal(result.data.heartRate[0].valueQuantity.code, '/min');
  assert.strictEqual(result.data.heartRate, result.raw.matches);
  report = { source: 'synthetic', fhirVersion: capabilities.data.fhirVersion,
    hapiVersion: capabilities.data.software?.version, pages, matches: ids.length, historyVersions: history.data.entry.length,
    commonHeartRate: true, nativeNotFound: true };
} catch (error) {
  if (logs) console.error(logs);
  throw error;
} finally {
  clearTimeout(timer);
  try { await device?.disconnect(); }
  finally {
    client?.close();
    child.stdin.end();
    const kill = setTimeout(() => child.kill('SIGKILL'), 3000);
    try {
      const result = await exited.catch(() => []);
      if (report) assert.deepEqual(result, [0, null], 'HAPI fixture must shut down cleanly');
    }
    finally { clearTimeout(kill); lines.close(); }
  }
}
console.log(JSON.stringify({ ...report, gracefulClose: true }, null, 2));
