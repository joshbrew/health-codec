import { writeFile } from 'node:fs/promises';
import { runInstalledPackageProof } from '../../health-codec-node/scripts/installed-package-proof.mjs';
const r = await runInstalledPackageProof({ name: 'tcx', packages: ['health-codec'], testRoot: new URL('../tests/', import.meta.url), files: [['tcx-installed.mjs', 'proof.mjs'], ['tcx-proof.mjs', 'tcx-proof.mjs'], ['fixtures/tcx-route-reference.tcx', 'fixture.tcx']] });
if (process.argv[2]) await writeFile(process.argv[2], JSON.stringify(r, null, 2) + '\n');console.log(JSON.stringify(r));
