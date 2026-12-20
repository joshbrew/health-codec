import { runInstalledPackageProof } from '../../health-codec-node/scripts/installed-package-proof.mjs';
import { writeFile } from 'node:fs/promises';
const r = await runInstalledPackageProof({ name: 'xiaomi-heart-rate', packages: ['health-codec'], testRoot: new URL('../tests/', import.meta.url), files: [['xiaomi-heart-rate-installed.mjs', 'proof.mjs'], ['xiaomi-heart-rate-proof.mjs', 'xiaomi-heart-rate-proof.mjs'], ['helio-strap-fixture.mjs', 'helio-strap-fixture.mjs']] });
if (process.argv[2]) await writeFile(process.argv[2], JSON.stringify(r, null, 2) + '\n');console.log(JSON.stringify(r));
