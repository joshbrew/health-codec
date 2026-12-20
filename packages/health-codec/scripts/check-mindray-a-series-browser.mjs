import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "Mindray A-Series serial CRC in actual browser worker",
  resources: {
    "/fixtures/a-series.mjs": fileURLToPath(
      new URL("../tests/fixtures/a-series.mjs", import.meta.url),
    ),
    "/a-series-proof.mjs": fileURLToPath(
      new URL("../tests/mindray-a-series-proof.mjs", import.meta.url),
    ),
  },
  proof: async () => {
    const { proveAseries } = await import("/a-series-proof.mjs");
    return {
      ...(await proveAseries(
        () => import("/core/clinical/mindray-a-series.js"),
        () => import("/core/api/index.js"),
      )),
      actualModuleWorker: true,
    };
  },
  validate: (r) => {
    assert.equal(r.zeroSeededCrc, true);
    assert.equal(r.corruptionRejected, true);
    assert.equal(r.deviceOpened, false);
    assert.equal(r.observations.blankInvalidPreserved, true);
    assert.equal(r.observations.exactAmplitude, true);
    assert.equal(r.alerts.repeatedStates, true);
    assert.equal(r.alerts.catalogTerms, 286);
    assert.equal(r.common.explicitEof, true);
    assert.equal(r.serialFeed.coalescedSingleRead, true);
    assert.equal(r.serialFeed.zeroWrites, true);
  },
});
