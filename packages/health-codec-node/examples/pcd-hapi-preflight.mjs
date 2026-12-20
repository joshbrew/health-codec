import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:net';
import { isAbsolute, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { adoptPcdSocket } from 'health-codec-node/ihe-pcd';
import { buildHl7Ack } from 'health-codec/clinical/hl7-v2';
import { pcdWaveformClock, pcdWaveformSamples, selectPcdMetrics } from 'health-codec/clinical/ihe-pcd';

const [java, libraries, extra] = process.argv.slice(2);
if (extra || !java || !libraries || !isAbsolute(java) || !isAbsolute(libraries)) {
  throw Error('Usage: node examples/pcd-hapi-preflight.mjs <absolute Java executable> <absolute HAPI lib directory>');
}
assert.ok((await stat(java)).isFile());
for (const jar of ['hapi-base-2.6.0.jar', 'hapi-structures-v26-2.6.0.jar']) {
  assert.ok((await stat(join(libraries, jar))).isFile());
}

const selectors = {
  heartRate: { type: 'NM', code: { identifier: '147842', codingSystem: 'MDC' } },
  ecg: { type: 'NA', code: { identifier: '131329', codingSystem: 'MDC' } },
};
const server = createServer();
server.maxConnections = 1;
let socket, link, child, childExit, timer;
let output = '';
const record = chunk => { output = (output + chunk).slice(-4000); };
try {
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  const connected = once(server, 'connection').then(([accepted]) => { socket = accepted; });
  const peer = fileURLToPath(new URL('./pcd-hapi-peer.java', import.meta.url));
  child = spawn(java, ['-Xmx128m', '-cp', join(libraries, '*'), peer, String(server.address().port)], {
    windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'],
  });
  child.stdout.on('data', record);
  child.stderr.on('data', record);
  childExit = once(child, 'close');
  void childExit.catch(() => {});
  const deadline = new Promise((_, reject) => {
    timer = setTimeout(() => {
      child.kill('SIGKILL');
      reject(Error('HAPI PCD exchange timed out'));
    }, 12000);
  });
  const exchange = (async () => {
    await Promise.race([connected, childExit.then(() => { throw Error('HAPI peer exited before connecting'); })]);
    link = adoptPcdSocket(socket, { security: 'plain', readTimeoutMs: 3000, writeTimeoutMs: 3000 });
    const accepted = await link.read();
    assert.equal(accepted.message.header.controlId, 'fixture-accepted');
    assert.equal(accepted.message.header.sendingApplication, 'FIXTURE');
    const metrics = selectPcdMetrics(accepted, selectors);
    assert.equal(metrics.heartRate[0].value.value.decimal, '072.00');
    assert.deepEqual(metrics.ecg[0].value.value.samples, ['-2', '0', '17']);
    const [wave] = accepted.waveforms;
    assert.deepEqual(pcdWaveformSamples(wave, { format: 'bigint' }), [-2n, 0n, 17n]);
    const timing = pcdWaveformClock(accepted, wave);
    assert.equal(timing.status, 'resolved');
    assert.deepEqual(timing.samplePeriodSeconds, { numerator: 1n, denominator: 500n });
    const ack = (report, decision, controlId) => buildHl7Ack(report.message, {
      decision, controlId, timestamp: '20261112120001+0000',
    });
    await link.api.transport.send(ack(accepted, { code: 'AA', responsibility: 'application-accepted' }, 'reply-accepted').raw);
    const rejected = await link.read();
    assert.equal(rejected.message.header.controlId, 'fixture-rejected');
    assert.equal(rejected.message.header.sendingApplication, 'UNEXPECTED');
    await link.api.transport.send(ack(rejected, { code: 'AR' }, 'reply-rejected').raw);
    assert.equal(await link.read(), null);
    assert.deepEqual(await link.close(), { forced: false });
    assert.deepEqual(await childExit, [0, null]);
    assert.match(output, /HAPI_PCD_ACKS AA AR/);
    return { source: 'synthetic', hl7Version: '2.6', profile: 'PCD-01/WCM0', acknowledgements: ['AA', 'AR'],
      scalar: '072.00', waveformSamples: wave.samples.length, sampleRateHz: 500, gracefulClose: true };
  })();
  console.log(JSON.stringify(await Promise.race([exchange, deadline]), null, 2));
} catch (error) {
  if (output) console.error(output);
  throw error;
} finally {
  clearTimeout(timer);
  if (child && child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
  try { await link?.close(); }
  finally {
    socket?.destroy();
    await childExit?.catch(() => {});
    if (server.listening) await new Promise(resolve => server.close(resolve));
  }
}
