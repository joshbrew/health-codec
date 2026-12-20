import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "CS-2500 typed laboratory reports in browser worker",
  resources: {
    "/cs2500-proof.mjs": fileURLToPath(
      new URL("../tests/sysmex-cs2500-proof.mjs", import.meta.url),
    ),
  },
  proof: async () => {
    const { proveCs2500 } = await import("/cs2500-proof.mjs");
    return {
      ...(await proveCs2500(
        () => import("/core/clinical/sysmex-cs2500.js"),
        () => import("/core/api/index.js"),
        () => import("/core/clinical/astm.js"),
      )),
      actualModuleWorker: true,
    };
  },
  validate: (r) => {
    assert.equal(r.actualModuleWorker, true);
    assert.equal(r.calibrationAndRepeatedLots, true);
    assert.equal(r.partialMaskedQc, true);
    assert.equal(r.deviceOpened, false);
    assert.equal(r.common.confirmedCleanup, true);
    assert.deepEqual(r.ous, {
      explicitProfile: true,
      codeLessLevels: true,
      rawCurveReferences: true,
      commonDevice: true,
    });
  },
});
