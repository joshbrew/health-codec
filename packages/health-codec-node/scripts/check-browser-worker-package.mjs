/** Optional real-browser check of the default workers from an installed core tarball. */
import { resolve } from 'node:path';
import { runInstalledPackageProof } from './installed-package-proof.mjs';

const playwright = process.env.HEALTH_CODEC_PLAYWRIGHT_PATH;
if (!playwright) {
  throw new Error('Set HEALTH_CODEC_PLAYWRIGHT_PATH to the entry point of an installed Playwright or playwright-core.');
}

const result = await runInstalledPackageProof({
  name: 'browser-workers',
  packages: ['health-codec'],
  files: [
    ['installed-browser-engine-proof.mjs', 'proof.mjs'],
    ['mediapipe-worker-runtime-fixture.mjs', 'mediapipe-worker-runtime-fixture.mjs'],
  ],
  proofArgs: [resolve(playwright)],
});
console.log(JSON.stringify(result, null, 2));
