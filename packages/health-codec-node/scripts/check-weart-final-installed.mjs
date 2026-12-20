import { writeFile } from 'node:fs/promises';
import { runInstalledPackageProof } from './installed-package-proof.mjs';
const result = await runInstalledPackageProof({ name: 'weart-final', typecheck: true, files: [['weart-server-proof.mjs', 'proof.mjs'], ['weart-control-peer.mjs', 'peer.mjs'], ['weart-device-fixture.mjs', 'weart-device-fixture.mjs'], ['weart-server-types.ts', 'consumer.ts']] });
if (process.env.HEALTH_CODEC_WEART_FINAL_INSTALLED_EVIDENCE) await writeFile(process.env.HEALTH_CODEC_WEART_FINAL_INSTALLED_EVIDENCE, JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify(result));
