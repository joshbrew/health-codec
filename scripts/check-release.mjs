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
  assert(!existsSync(join(cwd,'node_modules/dynamic-signal-filter')));
  const code = `import { createSource } from 'health-codec';
import { createHealthApi } from 'health-codec/api';
import { heartRateDevice } from 'health-codec/api/local/heart-rate';
import { createOuraProvider } from 'health-codec/cloud/oura';
import 'health-codec/processing';
const source = createSource({targetUserId:'sample',connectionId:'test',deviceId:'test',transport:'bluetooth'});
if (typeof createOuraProvider !== 'function' || source.deviceId !== 'test') throw Error('Missing provider or source');
const health = createHealthApi({strap:heartRateDevice()});
await health.close();`;
  writeFileSync(join(cwd,'example.ts'),code);
  run(join(root,'packages/health-codec/node_modules/typescript/bin/tsc'),'--strict','--target','es2022','--module','nodenext','example.ts');
  run('example.js');
  install('health-codec','health-codec-node','health-codec-zepp');
  run('--input-type=module','-e',`import { lslDevice } from 'health-codec-node/lsl';
    import { brainFlowDevice } from 'health-codec-node/brainflow';
    import { sensorMetrics } from 'health-codec-zepp/data';
    if (!sensorMetrics.length || [lslDevice,brainFlowDevice].some(x=>typeof x!=='function')) throw Error('Missing host API');`);
  console.log('Archive integrity, core-only TypeScript, Node and Zepp imports passed.');
} finally {
  rmSync(cwd,{recursive:true,force:true});
}
