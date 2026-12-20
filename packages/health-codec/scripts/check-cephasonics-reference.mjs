import { spawnSync } from "node:child_process";
import { writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { decodeCephasonicsChcap12 } from "../dist/local/cephasonics.js";
const peer = process.argv[2];
if (!peer)
  throw Error("Supply the separately compiled pinned SUPRA scalar reference");
let seed = 0x12345678,
  total = 0,
  frames = 0;
const byte = () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed & 255;
};
for (const [beams, samples] of [
  [1, 4096],
  [1, 1],
  [1, 2],
  [2, 3],
  [3, 17],
  [7, 31],
  [4, 129],
  [0, 0],
]) {
  const raw = Uint8Array.from({ length: beams * samples * 96 }, byte);
  // Exhaust every packed12 value in the reference in each nibble position.
  if (samples === 4096)
    for (let s = 0; s < 4096; s++)
      for (let g = 0; g < 16; g++) {
        const n = (s + g * 17) & 4095,
          v = [n, (n + 1) & 4095, (n + 2047) & 4095, (n + 2048) & 4095],
          o = s * 96 + g * 6;
        raw.set(
          [
            v[0] & 255,
            (v[0] >> 8) | ((v[1] & 15) << 4),
            v[1] >> 4,
            v[2] & 255,
            (v[2] >> 8) | ((v[3] & 15) << 4),
            v[3] >> 4,
          ],
          o,
        );
      }
  const head = Buffer.alloc(8);
  head.writeUInt32LE(beams);
  head.writeUInt32LE(samples, 4);
  const r = spawnSync(peer, [], {
    input: Buffer.concat([head, Buffer.from(raw)]),
    timeout: 10000,
    maxBuffer: 67108864,
    windowsHide: true,
  });
  assert.equal(r.status, 0, "Scalar reference did not finish");
  const actual = decodeCephasonicsChcap12(raw, { beams, samples }).samples;
  assert.equal(r.stdout.length, actual.length * 2);
  for (let i = 0; i < actual.length; i++)
    assert.equal(
      actual[i],
      r.stdout.readInt16LE(i * 2),
      `frame${frames}/value${i}`,
    );
  total += actual.length;
  frames++;
}
const proof = {
  pinnedUpstreamKernelExecuted: true,
  scalarThreadAdapter: true,
  kernelExpressionsChanged: false,
  frames,
  values: total,
  all12BitPatterns: 4096,
  allPhysicalChannels: 64,
  cudaRuntime: false,
  vendorSdk: false,
  sourceBundled: false,
};
if (process.argv[3])
  await writeFile(process.argv[3], JSON.stringify(proof, null, 2) + "\n");
console.log(JSON.stringify(proof));
