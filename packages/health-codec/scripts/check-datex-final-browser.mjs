import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "Datex final native windows and serial ownership in browser worker",
  resources: Object.fromEntries(
    ["datex-final-browser-proof.mjs", "datex-active-browser-proof.mjs"].map(
      (n) => [
        "/" + n,
        fileURLToPath(new URL("../tests/" + n, import.meta.url)),
      ],
    ),
  ),
  proof: async () => {
    const { proveDatexWindow } = await import("/datex-final-browser-proof.mjs"),
      { proveActiveDatex } = await import("/datex-active-browser-proof.mjs"),
      load = (p) => import("/core/" + p + (p === "api" ? "/index.js" : ".js"));
    return {
      nativeWindow: await proveDatexWindow(load),
      serial: await proveActiveDatex(load),
      actualModuleWorker: true,
    };
  },
  validate: (r) => {
    assert.equal(r.nativeWindow.nativeWindowRecords, 1025);
    assert.equal(r.nativeWindow.frozenCleanupReceipt, true);
    assert.equal(r.serial.cleanClose, true);
  },
});
