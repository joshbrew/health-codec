import { writeFile } from 'node:fs/promises';
import { runInstalledPackageProof } from './installed-package-proof.mjs';
const result = await runInstalledPackageProof({
  name: 'weart-tcp', typecheck: true,
  files: [['weart-tcp-proof.mjs', 'proof.mjs'], ['weart-tcp-types.ts', 'consumer.ts']],
});
if (process.env.HEALTH_CODEC_WEART_TCP_INSTALLED_EVIDENCE) await writeFile(process.env.HEALTH_CODEC_WEART_TCP_INSTALLED_EVIDENCE, JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify(result));
