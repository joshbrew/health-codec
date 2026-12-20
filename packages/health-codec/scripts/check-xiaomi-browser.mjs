import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { runBrowserMediaProof } from './browser-media-proof.mjs';
await runBrowserMediaProof({ title: 'Xiaomi scoped phone-store client in a module worker', resources: { '/xiaomi-proof.mjs': fileURLToPath(new URL('../tests/xiaomi-proof.mjs', import.meta.url)) },
  proof: async () => { const { proveXiaomi } = await import('/xiaomi-proof.mjs');return { ...await proveXiaomi(() => import('/core/local/xiaomi.js'), () => import('/core/api/index.js')), actualModuleWorker: true }; },
  validate: r => { assert.equal(r.actualModuleWorker, true);assert.equal(r.observedRecordMapping, true);assert.equal(r.nativeZeroAndClock, true);assert.equal(r.physicalXiaomi, false); },
});
