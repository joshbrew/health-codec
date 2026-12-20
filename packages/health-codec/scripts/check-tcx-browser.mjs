import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { runBrowserMediaProof } from './browser-media-proof.mjs';
await runBrowserMediaProof({ title: 'Canonical TCX replay in a module worker', resources: { '/tcx-proof.mjs': fileURLToPath(new URL('../tests/tcx-proof.mjs', import.meta.url)), '/fixture.tcx': fileURLToPath(new URL('../tests/fixtures/tcx-route-reference.tcx', import.meta.url)) },
  proof: async () => { const { proveTcx } = await import('/tcx-proof.mjs');return { ...await proveTcx(() => import('/core/files/tcx.js'), () => import('/core/api/index.js'), await (await fetch('/fixture.tcx')).text()), actualModuleWorker: true }; },
  validate: r => { assert.equal(r.actualModuleWorker, true);assert.equal(r.canonicalParser, true);assert.equal(r.finiteEof, true);assert.equal(r.actualXiaomiCapture, false); },
});
