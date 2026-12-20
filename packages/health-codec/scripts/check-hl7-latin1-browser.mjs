import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "Explicit HL7 ISO8859-1 in browser worker",
  resources: {
    "/latin1-proof.mjs": fileURLToPath(
      new URL("../tests/hl7-latin1-proof.mjs", import.meta.url),
    ),
  },
  proof: async () => {
    const { proveLatin1 } = await import("/latin1-proof.mjs");
    return {
      ...(await proveLatin1((p) => import("/core/" + p + ".js"))),
      actualModuleWorker: true,
    };
  },
  validate: (r) => {
    assert.equal(r.highOctets, 128);
    assert.equal(r.sameEncodingAck, true);
    assert.equal(r.c1Preserved, true);
  },
});
