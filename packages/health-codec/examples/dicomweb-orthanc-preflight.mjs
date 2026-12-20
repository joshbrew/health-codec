import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, rm, stat, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { basename, dirname, isAbsolute, join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { createDicomWebClient, dicomAttribute } from 'health-codec/clinical/dicomweb';

const syntax = '1.2.840.10008.1.2.1';
const uid = () => '2.25.' + BigInt('0x' + randomUUID().replaceAll('-', ''));
const patient = 'SYNTHETIC-' + randomUUID();
const studyUid = uid();

function element(group, tag, vr, value) {
  const raw = Buffer.isBuffer(value) ? value : Buffer.from(String(value), 'ascii');
  const pad = raw.length % 2;
  const long = vr === 'OB' || vr === 'OW';
  const header = Buffer.alloc(long ? 12 : 8);
  header.writeUInt16LE(group, 0);
  header.writeUInt16LE(tag, 2);
  header.write(vr, 4, 'ascii');
  if (long) header.writeUInt32LE(raw.length + pad, 8);
  else header.writeUInt16LE(raw.length + pad, 6);
  return Buffer.concat([header, raw, Buffer.alloc(pad, vr === 'UI' || long ? 0 : 32)]);
}
const us = value => {
  const bytes = Buffer.alloc(2);
  bytes.writeUInt16LE(value);
  return bytes;
};

function makeImage(modality, sopClass, frames) {
  const seriesUid = uid(), instanceUid = uid();
  const meta = Buffer.concat([
    element(2, 1, 'OB', Buffer.from([0, 1])),
    element(2, 2, 'UI', sopClass),
    element(2, 3, 'UI', instanceUid),
    element(2, 16, 'UI', syntax),
    element(2, 18, 'UI', uid()),
  ]);
  const metaLength = Buffer.alloc(4);
  metaLength.writeUInt32LE(meta.length);
  const data = Buffer.concat([
    Buffer.alloc(128), Buffer.from('DICM'), element(2, 0, 'UL', metaLength), meta,
    element(8, 0x16, 'UI', sopClass),
    element(8, 0x18, 'UI', instanceUid),
    element(8, 0x20, 'DA', '20260101'),
    element(8, 0x30, 'TM', '120000'),
    element(8, 0x60, 'CS', modality),
    element(0x10, 0x10, 'PN', 'SYNTHETIC^ONLY'),
    element(0x10, 0x20, 'LO', patient),
    element(0x20, 0x0d, 'UI', studyUid),
    element(0x20, 0x0e, 'UI', seriesUid),
    element(0x20, 0x11, 'IS', modality === 'MR' ? '1' : '2'),
    element(0x20, 0x13, 'IS', '1'),
    element(0x28, 2, 'US', us(1)),
    element(0x28, 4, 'CS', 'MONOCHROME2'),
    ...(frames.length > 1 ? [element(0x28, 8, 'IS', frames.length)] : []),
    element(0x28, 0x10, 'US', us(2)),
    element(0x28, 0x11, 'US', us(2)),
    element(0x28, 0x100, 'US', us(8)),
    element(0x28, 0x101, 'US', us(8)),
    element(0x28, 0x102, 'US', us(7)),
    element(0x28, 0x103, 'US', us(0)),
    element(0x7fe0, 0x10, 'OB', Buffer.concat(frames)),
  ]);
  return { modality, path: { studyUid, seriesUid, instanceUid }, data, frames };
}

async function localPort() {
  const server = createServer();
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  await new Promise(resolve => server.close(resolve));
  return port;
}

const [exe, plugin, extra] = process.argv.slice(2);
if (extra || !exe || !plugin || !isAbsolute(exe) || !isAbsolute(plugin)) {
  throw Error('Usage: node examples/dicomweb-orthanc-preflight.mjs <absolute Orthanc executable> <absolute DICOMweb plugin>');
}
await Promise.all([exe, plugin].map(async path => assert.ok((await stat(path)).isFile(), 'Expected a native file')));
const port = await localPort();
const origin = 'http://127.0.0.1:' + port;
const directory = await mkdtemp(join(tmpdir(), 'health-codec-dicomweb-'));
let child, pacs, logs = '', exited, startupError;
const serverName = 'Health Codec synthetic preflight ' + randomUUID();
const password = randomBytes(24).toString('hex');
const authorization = 'Basic ' + Buffer.from('preflight:' + password).toString('base64');
const request = async (url, options = {}) => {
  assert.equal(new URL(url).origin, origin, 'Only the temporary Orthanc origin is allowed');
  return fetch(url, {
    ...options, redirect: 'error', signal: options.signal ?? AbortSignal.timeout(5000),
    headers: { ...Object.fromEntries(new Headers(options.headers)), authorization },
  });
};

try {
  const config = join(directory, 'orthanc.json');
  await writeFile(config, JSON.stringify({
    Name: serverName, StorageDirectory: join(directory, 'storage'),
    IndexDirectory: join(directory, 'index'), DicomServerEnabled: false, HttpPort: port,
    RemoteAccessAllowed: false, AuthenticationEnabled: true, RegisteredUsers: { preflight: password },
    Plugins: [plugin], DicomWeb: { Enable: true, Root: '/dicom-web/', EnableWado: false },
  }), { mode: 0o600 });
  child = spawn(exe, [config], { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] });
  exited = once(child, 'close').catch(error => { startupError = error; });
  child.stderr.on('data', chunk => { logs = (logs + chunk).slice(-5000); });
  let system;
  for (let attempt = 0; attempt < 80 && child.exitCode === null; attempt++) {
    if (startupError) throw startupError;
    const response = await request(origin + '/system', { signal: AbortSignal.timeout(500) }).catch(() => null);
    if (response?.ok) {
      system = await response.json();
      if (system.Name === serverName) break;
      throw Error('The selected local port already serves another Orthanc instance');
    }
    await response?.body?.cancel();
    await delay(125);
  }
  assert.ok(system, 'Orthanc startup failed');
  const pluginInfo = await request(origin + '/plugins/dicom-web');
  assert.equal(pluginInfo.status, 200, 'Orthanc DICOMweb plugin must be loaded');
  const pluginVersion = (await pluginInfo.json()).Version;
  const examples = [
    makeImage('MR', '1.2.840.10008.5.1.4.1.1.4', [Buffer.from([0, 1, 2, 255])]),
    makeImage('US', '1.2.840.10008.5.1.4.1.1.3.1', [Buffer.from([7, 8, 9, 10]), Buffer.from([11, 12, 13, 14])]),
  ];
  for (const image of examples) {
    const uploaded = await request(origin + '/instances', { method: 'POST', headers: { 'content-type': 'application/dicom' }, body: image.data });
    assert.equal(uploaded.status, 200, 'Orthanc must accept the generated image');
    await uploaded.body?.cancel();
  }
  const baseUrl = origin + '/dicom-web/';
  pacs = createDicomWebClient({ baseUrl, allowHttpLoopback: true, fetch: request });
  const studies = await pacs.search.studies({ match: { PatientID: patient } });
  assert.equal(studies.data.length, 1);
  assert.equal(dicomAttribute(studies.data[0], '0020000D', 'UI').Value[0], studyUid);
  const series = await pacs.search.series({ studyUid });
  assert.equal(series.data.length, 2);
  const checks = [];
  for (const image of examples) {
    const metadata = await pacs.metadata.instance(image.path);
    assert.equal(dicomAttribute(metadata.data[0], '00080060', 'CS').Value[0], image.modality);
    const instances = [];
    for await (const part of pacs.retrieve.instance(image.path, { transferSyntax: syntax })) instances.push(part.body);
    assert.equal(instances.length, 1);
    assert.equal(Buffer.from(instances[0]).subarray(128, 132).toString(), 'DICM');
    const requested = image.frames.length;
    const frames = [];
    for await (const part of pacs.retrieve.frames(image.path, [requested], { transferSyntax: syntax })) {
      assert.equal(part.transferSyntax, syntax);
      frames.push(part.body);
    }
    assert.deepEqual(Buffer.concat(frames), image.frames[requested - 1]);
    checks.push({ modality: image.modality, instanceBytes: instances[0].length, frame: requested, frameBytes: image.frames[requested - 1].length });
  }
  console.log(JSON.stringify({ source: 'synthetic', orthanc: system.Version, dicomWebPlugin: pluginVersion, checks }, null, 2));
} catch (error) {
  if (logs) console.error(logs);
  throw error;
} finally {
  pacs?.close();
  if (child && child.exitCode === null && child.signalCode === null && child.pid) {
    child.kill('SIGKILL');
  }
  await exited;
  const target = resolve(directory);
  assert.equal(dirname(target), resolve(tmpdir()));
  assert.match(basename(target), /^health-codec-dicomweb-[a-z0-9]+$/i);
  await rm(target, { recursive: true, force: true });
}
