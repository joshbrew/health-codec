import { writeFile } from 'node:fs/promises';
import { runInstalledPackageProof } from './installed-package-proof.mjs';
const result = await runInstalledPackageProof({ name: 'weart-device', typecheck: true,
  files: [['weart-device-proof.mjs', 'proof.mjs'], ['weart-device-fixture.mjs', 'fixture.mjs'], ['weart-device-types.ts', 'consumer.ts']],
});
if (process.env.HEALTH_CODEC_WEART_DEVICE_INSTALLED_EVIDENCE) await writeFile(process.env.HEALTH_CODEC_WEART_DEVICE_INSTALLED_EVIDENCE, JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify(result));
