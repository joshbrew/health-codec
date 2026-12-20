import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { runBrowserMediaProof } from './browser-media-proof.mjs';
await runBrowserMediaProof({ title: 'Xiaomi selected HR broadcast in a module worker', resources: Object.fromEntries(['xiaomi-heart-rate-proof.mjs', 'helio-strap-fixture.mjs'].map(p => ['/' + p, fileURLToPath(new URL('../tests/' + p, import.meta.url))])),
  proof: async () => { const { proveXiaomiHeartRate } = await import('/xiaomi-heart-rate-proof.mjs');return { ...await proveXiaomiHeartRate(() => import('/core/local/xiaomi/heart-rate.js'), () => import('/core/api/index.js')), actualModuleWorker: true }; },
  validate: r => { assert.equal(r.actualModuleWorker, true);assert.equal(r.nativeBpmRrContactEnergy, true);assert.equal(r.modelSettingGuidance, true);assert.equal(r.physicalXiaomi, false); },
});
