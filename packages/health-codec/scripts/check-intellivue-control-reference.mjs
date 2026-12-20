import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { writeFile } from "node:fs/promises";
import * as api from "../dist/clinical/intellivue.js";
import { accepted, offer } from "../tests/fixtures/intellivue-control.mjs";
const p = spawnSync(
  process.env.PYTHON ?? "python",
  [
    fileURLToPath(
      new URL("./reference-intellivue-control.py", import.meta.url),
    ),
  ],
  { encoding: "utf8", maxBuffer: 2097152, windowsHide: true },
);
assert.equal(p.status, 0, p.stderr);
const reference = JSON.parse(p.stdout),
  options = { profile: offer.profile, contextId: 2 };
const negotiated = api.negotiateIntellivueAssociation(
  offer,
  api.decodeIntellivueAssociation(accepted(), { profile: offer.profile }),
);
let bytes = 0;
const hash = createHash("sha256");
for (const v of reference.vectors) {
  const request = api.encodeIntellivueAssociationRequest(v.offer);
  assert.equal(Buffer.from(request).toString("hex"), v.request);
  const frame = api.decodeIntellivueDataExport(
      Uint8Array.from(Buffer.from(v.mds, "hex")),
      options,
    ),
    mds = api.decodeIntellivueMdsCreate(frame);
  assert.equal(mds.attributes[0].kind, "opaque");
  const ack = api.encodeIntellivueMdsCreateResult(mds, v.now);
  assert.equal(Buffer.from(ack).toString("hex"), v.ack);
  const poll = api.encodeIntellivuePollRequest({
    ...v.pollOptions,
    profile: offer.profile,
    mds,
    negotiated,
  });
  assert.equal(Buffer.from(poll).toString("hex"), v.poll);
  for (const b of [request, ack, poll]) {
    hash.update(b);
    bytes += b.length;
  }
}
const evidence = {
  independentAssociationVectors: reference.vectors.length,
  independentMdsAcknowledgments: reference.vectors.length,
  independentPollVectors: reference.vectors.length,
  encodedBytes: bytes,
  sha256: hash.digest("hex"),
  sourcePresentationBytes: reference.sourcePresentationBytes,
  synthetic: true,
  physicalHardware: false,
  optionalBackends: 0,
};
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(evidence, null, 2) + "\n");
console.log(JSON.stringify(evidence));
