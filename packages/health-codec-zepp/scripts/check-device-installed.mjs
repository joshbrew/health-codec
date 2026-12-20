import { runInstalledPackageProof } from '../../health-codec-node/scripts/installed-package-proof.mjs';
import { writeFile } from 'node:fs/promises';
const common = await runInstalledPackageProof({ name: 'zepp-device', packages: ['health-codec', 'health-codec-zepp'], testRoot: new URL('../tests/', import.meta.url), files: [['device-installed.mjs', 'proof.mjs'], ['device-proof.mjs', 'device-proof.mjs']] });
const portable = await runInstalledPackageProof({ name: 'zepp-portable', packages: ['health-codec-zepp'], testRoot: new URL('../tests/', import.meta.url), files: [['data-installed.mjs', 'proof.mjs']] });
const result = { common, portable };if (process.argv[2]) await writeFile(process.argv[2], JSON.stringify(result, null, 2) + '\n');console.log(JSON.stringify(result));
