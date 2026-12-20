import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { runInstalledPackageProof } from './installed-package-proof.mjs';

const pythonPath = process.env.HEALTH_CODEC_ULTRALEAP_PYTHON;
if (!pythonPath) throw Error('Set explicit HEALTH_CODEC_ULTRALEAP_PYTHON');
const dll = pathToFileURL(resolve(process.env.HEALTH_CODEC_ULTRALEAP_DRIVER_FIXTURE ?? '.temp/ultraleap-native-fixture/driver.dll')).href;
const result = await runInstalledPackageProof({
  name: 'ultraleap-haptics-server', pythonPath, typecheck: true,
  files: [
    ['ultraleap-haptics-server-installed.mjs', 'proof.mjs'],
    ['ultraleap-haptics-server-proof.mjs', 'flow.mjs'],
    ['ultraleap-haptics-server-types.ts', 'consumer.ts'],
    [dll, 'normal.dll'],
  ],
});
const evidencePath = process.env.HEALTH_CODEC_ULTRALEAP_SERVER_INSTALLED_EVIDENCE;
if (evidencePath) await writeFile(evidencePath, JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify(result));
