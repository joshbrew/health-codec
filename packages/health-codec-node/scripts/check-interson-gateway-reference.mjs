import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { createServer } from "node:net";
import { join } from "node:path";
import { createHealthApi } from "health-codec/api";
import { intersonOpenIgtLinkDevice } from "../src/interson.mjs";
const [base, output] = process.argv.slice(2),
  vectors = JSON.parse(
    await readFile(join(base, "gateway-vectors.json"), "utf8"),
  ),
  hash = (value) => createHash("sha256").update(value).digest("hex");
let samples = 0,
  metadata = 0,
  writes = 0;
for (const f of vectors.frames) {
  const wire = await readFile(join(base, f.path)),
    sockets = new Set();
  const server = createServer((socket) => {
    sockets.add(socket);
    socket.on("error", () => {});
    socket.on("data", (b) => {
      writes += b.length;
    });
    socket.once("close", () => sockets.delete(socket));
    socket.end(wire);
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const d = createHealthApi({
    scan: intersonOpenIgtLinkDevice({
      host: "127.0.0.1",
      port: server.address().port,
      deviceName: "IntersonRF",
      format: f.format,
    }),
  }).device("scan");
  try {
    await d.start({});
    const r = await d.getImaging();
    assert.equal(r.status, "ok");
    const m = r.raw.native.message;
    assert.equal(m.header.version, 2);
    assert.equal(m.header.timestamp.raw, BigInt(f.clock));
    assert.equal(m.endian, f.endian);
    assert.equal(hash(m.raw), f.wireSha256);
    assert.equal(hash(m.pixelBytes), f.pixelSha256);
    assert.deepEqual([...m.matrixColumnTriplets], f.matrix);
    assert.equal(m.coordinateSystem, "LPS");
    assert.equal(m.extended.messageId, 0xffffffff);
    assert.deepEqual(
      [...m.extended.raw.subarray(12)],
      [0xde, 0xad, 0xbe, 0xef],
    );
    assert.deepEqual(
      m.extended.metadata.map((e) => ({
        key: e.key,
        encoding: e.encoding,
        bytes: [...e.valueBytes],
      })),
      f.metadata,
    );
    for (const e of m.extended.metadata) {
      assert.equal(e.keyBytes.buffer, m.raw.buffer);
      assert.equal(e.valueBytes.buffer, m.raw.buffer);
    }
    assert.equal(m.pixelBytes.buffer, m.raw.buffer);
    assert.notEqual(m.raw.buffer, r.data.imaging.raw.buffer);
    assert.equal(r.data.imaging.samples.length, f.count);
    for (let i = 0; i < f.count; i++)
      assert.equal(
        r.data.imaging.samples[i],
        ((i * 103 + f.seed) & 65535) - 32768,
      );
    samples += f.count;
    metadata += f.metadata.length;
    assert.equal((await d.getImaging()).raw.kind, "end");
    assert.equal(d.api.connection().stats().cachedFrames, 0);
    await d.disconnect();
    assert.equal(d.api.lastCloseResult.forced, false);
  } finally {
    await d.disconnect();
    for (const socket of sockets) socket.destroy();
    await new Promise((resolve) => server.close(resolve));
  }
}
assert.equal(writes, 0);
const proof = {
  independentStdlib: true,
  sourceHashesChecked: vectors.sourceHashesChecked,
  actualLoopbackTcp: true,
  headerVersions: [2],
  frames: vectors.frames.length,
  samples,
  metadataEntries: metadata,
  allSamplesCompared: true,
  rawAndPixelHashes: true,
  duplicateOpaqueMetadata: true,
  completeBackingAliases: true,
  fullUnsignedClock: true,
  uncalibratedGeometryPreserved: true,
  controlWrites: writes,
  cleanClose: true,
  vendorSdk: false,
  physicalHardware: false,
};
if (output) await writeFile(output, JSON.stringify(proof, null, 2) + "\n");
console.log(JSON.stringify(proof));
