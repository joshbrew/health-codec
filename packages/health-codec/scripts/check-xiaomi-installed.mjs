import { runInstalledPackageProof } from '../../health-codec-node/scripts/installed-package-proof.mjs';
import { writeFile } from 'node:fs/promises';
const result = await runInstalledPackageProof({ name: 'xiaomi', packages: ['health-codec'], testRoot: new URL('../tests/', import.meta.url), files: [['xiaomi-installed.mjs', 'proof.mjs'], ['xiaomi-proof.mjs', 'xiaomi-proof.mjs']] });
if (process.argv[2]) await writeFile(process.argv[2], JSON.stringify(result, null, 2) + '\n');console.log(JSON.stringify(result));
