import {execFileSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,readFileSync,rmSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

const root = fileURLToPath(new URL('../',import.meta.url));
const release = join(root,'release');
const manifest = JSON.parse(readFileSync(join(release,'manifest.json'),'utf8'));
const archives = new Map();
for (const {name,filename,integrity} of manifest) {
  const path = join(release,filename);
  assert.equal('sha512-'+createHash('sha512').update(readFileSync(path)).digest('base64'),integrity,filename);
  archives.set(name,path);
}
const cwd = mkdtempSync(join(tmpdir(),'codec-consumer-'));
const run = (...args) => execFileSync(process.execPath,args,{cwd,stdio:'inherit'});
const install = (...names) => run(process.env.npm_execpath,'install','--ignore-scripts','--offline','--no-audit','--no-fund',...names.map(n=>archives.get(n)));
try {
  writeFileSync(join(cwd,'package.json'),JSON.stringify({private:true,type:'module'}));
  install('health-codec');
  const guide = readFileSync(join(cwd,'node_modules/health-codec/docs/start/QUICKSTART.md'),'utf8');
  const pulse = guide.match(/^~~~js\r?\n([\s\S]*?)^~~~/m)?.[1];
  assert(pulse, 'Quick start needs a runnable JavaScript example');
  writeFileSync(join(cwd,'pulse.mjs'),pulse);
  const printed = execFileSync(process.execPath,['pulse.mjs'],{cwd,encoding:'utf8'}).trim();
  assert.equal(printed,'[ 70, 71, 72 ]');
  assert(guide.includes(printed),'Quick start output changed');
  console.log('Offline first reading passed');
  assert(!existsSync(join(cwd,'node_modules/dynamic-signal-filter')));
  const code = `import { createSource } from 'health-codec';
import { createHealthApi } from 'health-codec/api';
import { heartRateDevice } from 'health-codec/api/local/heart-rate';
import { createOuraProvider } from 'health-codec/cloud/oura';
import 'health-codec/processing';
const source = createSource({targetUserId:'sample',connectionId:'test',deviceId:'test',transport:'bluetooth'});
if (typeof createOuraProvider !== 'function' || source.deviceId !== 'test') throw Error('Missing provider or source');
const health = createHealthApi({strap:heartRateDevice()});
const strap = health.device('strap');
  async function checkTypes() {
  strap.subscribe('heartRate', {
    onData(measurement, reading) {
      const bpm: number = measurement.hr;
      const intervals: Float64Array = reading.raw.rrIntervalsMs;
    }
  });
  const recording = strap.record('heartRate', {
    batchSize: 10,
    select: data => ({value:data.hr, timeMs:data.timestamp, clockId:'unix:host'}),
    onBatch(batch) { const times: Float64Array = batch.timestampsMs; }
  });
  const sample: number = recording.latest(1).channels[0].values[0];
    const batch = await recording.getBatch(5, { maxWaitMs: 1000 });
    if (batch) { const times: Float64Array = batch.timestampsMs; }
  // @ts-expect-error The Bluetooth heart-rate strap cannot stream EEG.
  strap.record('eeg');
}
await health.close();`;
  writeFileSync(join(cwd,'example.ts'),code);
  run(join(root,'packages/health-codec/node_modules/typescript/bin/tsc'),'--strict','--target','es2022','--module','nodenext','example.ts');
  run('example.js');
  for (const demo of ['replay-eeg', 'sleep-report', 'compare-signals', 'get-batches']) {
    run(join(cwd, 'node_modules/health-codec/examples/apps', demo + '.mjs'));
  }
  install('health-codec','health-codec-node','health-codec-zepp');
  // Run the same two blocks a reader copies, without a network request or hardware.
  for (const [id, expected] of [
    ['oura', 'demo-night'],
    ['zepp', 'current: 72'],
    ['empatica', '70, 71, 72'],
  ]) {
    const page = readFileSync(join(root, 'packages/health-codec/src/integrations', id, 'README.md'), 'utf8');
    const blocks = [...page.matchAll(/^~~~(?:js|javascript)\r?\n([\s\S]*?)^~~~/gm)];
    assert(blocks[1][1].includes('await runSensor('), id);
    writeFileSync(join(cwd, 'sensor.mjs'), blocks[0][1] + '\n' + blocks[1][1]);
    const output = execFileSync(process.execPath, ['sensor.mjs'], { cwd, encoding: 'utf8' });
    assert(output.includes(expected), id + ' quick start output: ' + output);
    console.log(id, 'quick start passed');
  }
  for (const example of ['lsl-eeg', 'brainflow-eeg', 'live-heart-rate']) {
    run('--input-type=module','-e', "import './node_modules/health-codec/examples/apps/" + example + ".mjs'");
  }
  const contracts = readFileSync(join(root, 'packages/health-codec-node/tests/generated/device-contracts.ts'));
  writeFileSync(join(cwd, 'contracts.ts'), contracts);
  run(join(root, 'packages/health-codec/node_modules/typescript/bin/tsc'),
    '--strict', '--target', 'es2022', '--module', 'nodenext', '--noEmit', 'contracts.ts');
  run('--input-type=module','-e',`import { lslDevice } from 'health-codec-node/lsl';
    import { brainFlowDevice } from 'health-codec-node/brainflow';
    import { sensorMetrics } from 'health-codec-zepp/data';
    if (!sensorMetrics.length || [lslDevice,brainFlowDevice].some(x=>typeof x!=='function')) throw Error('Missing host API');`);
  console.log('Archive integrity, core-only TypeScript, Node and Zepp imports passed.');
} finally {
  rmSync(cwd,{recursive:true,force:true});
}
