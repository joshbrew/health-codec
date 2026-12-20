import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "CN9.03 typed reports in browser worker",
  resources: {
    "/cn-proof.mjs": fileURLToPath(
      new URL("../tests/sysmex-cn-proof.mjs", import.meta.url),
    ),
  },
  proof: async () => {
    const { proveCn } = await import("/cn-proof.mjs");
    return {
      ...(await proveCn(
        () => import("/core/clinical/sysmex-cn.js"),
        () => import("/core/api/index.js"),
        () => import("/core/clinical/astm.js"),
      )),
      actualModuleWorker: true,
    };
  },
  validate: (r) => {
    assert.equal(r.actualModuleWorker, true);
    assert.equal(r.selectedModels, 4);
    assert.equal(r.repeatedQcControls, true);
    assert.equal(r.deviceOpened, false);
    assert.equal(r.resultViews, true);
    assert.equal(r.common.singleCursor, true);
  },
});
