import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { createHash } from "node:crypto";
import { createMoticonEndpointDecoder } from "../dist/local/moticon-endpoint.js";
const root = resolve(process.argv[2] ?? "../../.temp/moticon-direct-reference");
execFileSync(
  "python",
  [
    fileURLToPath(new URL("./reference-moticon-endpoint.py", import.meta.url)),
    root,
  ],
  { encoding: "utf8" },
);
const expected = JSON.parse(
    await readFile(resolve(root, "synthetic-reference.json"), "utf8"),
  ),
  wire = new Uint8Array(await readFile(resolve(root, "synthetic-frames.bin"))),
  d = createMoticonEndpointDecoder({ profile: "opengo-guide-3.4-u16be" }),
  sizes = [1, 2, 3, 17, 4093, 1024],
  hash = createHash("sha256");
let at = 0,
  n = 0,
  messages = 0,
  empty = 0;
while (at < wire.length) {
  const size = Math.min(sizes[n++ % sizes.length], wire.length - at);
  assert.equal(
    d.feed(wire.subarray(at, at + size), (f) => {
      assert.equal(f.payload.buffer, f.raw.buffer);
      assert.equal(f.payload.length, f.length);
      hash.update(f.raw);
      messages++;
      if (!f.length) empty++;
    }),
    size,
  );
  at += size;
}
assert.equal(messages, expected.messages);
assert.equal(empty, expected.emptyMessages);
assert.equal(d.stats().consumedBytes, expected.wireBytes);
assert.equal(d.stats().pendingBytes, 0);
assert.equal(hash.digest("hex"), expected.sha256);
d.finish();
assert.equal(d.stats().workspaceBytes, 0);
const proof = {
  ...expected,
  independentPythonStdlib: true,
  fragmentedAndCoalesced: true,
  allEnvelopeBytesComparedByDigest: true,
  sharedPayloadViews: true,
  originalDeviceCapture: false,
};
await writeFile(
  resolve(root, "reference-evidence.json"),
  JSON.stringify(proof, null, 2) + "\n",
);
console.log(JSON.stringify(proof));
