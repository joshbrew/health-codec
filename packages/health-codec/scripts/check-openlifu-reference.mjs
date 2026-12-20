import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import {
  decodeOpenLifuPacket,
  createOpenLifuDecoder,
} from "../dist/local/openlifu.js";
const ref = JSON.parse(await readFile(process.argv[2], "utf8"));
assert.equal(ref.vectors.length, 512);
assert.equal(ref.hardwareSdkImported, false);
assert.equal(ref.pureUpstreamPacketClassExecuted, true);
let exactBytes = 0,
  streamed = 0;
const d = createOpenLifuDecoder();
for (const v of ref.vectors) {
  const raw = Uint8Array.from(Buffer.from(v.raw, "base64")),
    p = decodeOpenLifuPacket(raw);
  for (const k of ["id", "packetType", "command", "address", "reserved"])
    assert.equal(p[k], v[k]);
  assert.equal(p.dataLength, v.payloadLength);
  assert.equal(
    createHash("sha256").update(p.payload).digest("hex"),
    v.payloadSha256,
  );
  assert.deepEqual(p.raw, raw);
  for (let i = 0; i < raw.length; i += 7)
    d.feed(raw.subarray(i, i + 7), (value) => {
      assert.deepEqual(value.raw, raw);
      streamed++;
    });
  exactBytes += raw.length;
}
assert.equal(streamed, 512);
d.close();
assert.equal(d.stats().capacityBytes, 0);
const result = {
  sourceCommit: ref.sourceCommit,
  pureUpstreamPacketClassExecuted: true,
  independentBinasciiCrc: true,
  packets: 512,
  exactBytes,
  fragmentBytes: 7,
  closedScratchCapacityBytes: 0,
  hardwareSdkImported: false,
  physicalHardware: false,
};
if (process.argv[3])
  await writeFile(process.argv[3], JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify(result));
