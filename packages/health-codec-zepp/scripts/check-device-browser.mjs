import { build } from '../../health-codec/node_modules/esbuild/lib/main.js';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { runBrowserMediaProof } from '../../health-codec/scripts/browser-media-proof.mjs';
const root = fileURLToPath(new URL('../', import.meta.url));
const result = await build({ absWorkingDir: root, stdin: { contents: "export{zeppSnapshotDevice}from'health-codec-zepp/device';export{createHealthApi}from'health-codec/api';", resolveDir: root }, bundle: true, platform: 'browser', format: 'esm', target: 'es2022', write: false, metafile: true });
const modules = Object.values(result.metafile.outputs).flatMap(o => Object.entries(o.inputs).filter(([, v]) => v.bytesInOutput > 0).map(([p]) => p.replaceAll('\\', '/'))).filter(p => p !== '<stdin>');
for (const name of modules) assert.ok(['lib/device.mjs', 'lib/data.mjs', 'app/lib/metric-catalog.js', '../health-codec/dist/api/index.js'].includes(name), name);
const output = new URL('../../../.temp/zepp-workflow/', import.meta.url);await mkdir(output, { recursive: true });
const bundle = new URL('device-bundle.mjs', output);await writeFile(bundle, result.outputFiles[0].contents);
await writeFile(new URL('bundle.json', output), JSON.stringify({ bytes: result.outputFiles[0].contents.length, modules, otherDevices: false, server: false, googleSdk: false, zeppRuntime: false }, null, 2) + '\n');
await runBrowserMediaProof({ title: 'Zepp canonical snapshot in a module worker', resources: { '/device.mjs': fileURLToPath(bundle), '/device-proof.mjs': fileURLToPath(new URL('../tests/device-proof.mjs', import.meta.url)) },
  proof: async () => { const { proveZeppSnapshot } = await import('/device-proof.mjs');return { ...await proveZeppSnapshot(() => import('/device.mjs'), () => import('/device.mjs')), actualModuleWorker: true }; },
  validate: r => { assert.equal(r.actualModuleWorker, true);assert.equal(r.canonicalEnvelope, true);assert.equal(r.selectedRaw, true);assert.equal(r.physicalWatch, false); },
});
