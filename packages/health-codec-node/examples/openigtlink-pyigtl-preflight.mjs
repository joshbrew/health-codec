/** Verify a separate OpenIGTLink sender against the normal Node entry point. */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { openIgtPixelValues } from "health-codec/clinical/openigtlink";
import { connectOpenIgtLink } from "health-codec-node/openigtlink";

const executable =
  process.argv[2] ?? (process.platform === "win32" ? "python" : "python3");
const script = fileURLToPath(new URL("./openigtlink-pyigtl-peer.py", import.meta.url));
const peer = spawn(executable, [script], { stdio: ["ignore", "pipe", "inherit"] });
const exited = once(peer, "close");
const output = createInterface({ input: peer.stdout });
let link;

try {
  const [line] = await Promise.race([
    once(output, "line", { signal: AbortSignal.timeout(10_000) }),
    exited.then(([code, signal]) => {
      throw Error(`pyigtl peer exited before reporting its port (${signal ?? code})`);
    }),
  ]);
  const ready = /^IGTL_PREFLIGHT (\d+) ([\w.+-]+)$/.exec(line);
  assert.ok(ready, "expected the pyigtl peer's port and version");
  const [, port, version] = ready;
  link = await connectOpenIgtLink({
    host: "127.0.0.1",
    port: Number(port),
    maxChunkBytes: 23,
    connectTimeoutMs: 5_000,
    readTimeoutMs: 5_000,
  });

  const messages = [];
  for await (const { message, readTimeMs } of link.messages) {
    assert.ok(Number.isFinite(readTimeMs));
    assert.equal(message.header.timestamp.raw, (1_760_000_000n << 32n) | 0x4000_0000n);
    assert.equal(message.raw.buffer, message.content.buffer);
    messages.push(message);
  }
  assert.deepEqual(
    messages.map(({ kind, header }) => [kind, header.type, header.deviceName, header.version]),
    [
      ["image", "IMAGE", "synthetic-frame", 1],
      ["image", "IMAGE", "synthetic-volume", 2],
      ["transform", "TRANSFORM", "synthetic-pose", 1],
      ["unknown", "STRING", "synthetic-note", 1],
    ],
  );

  const [image, volume, pose, opaque] = messages;
  assert.equal(image.extended, null);
  assert.deepEqual([image.size, image.scalarName, image.coordinateSystem], [[4, 3, 1], "uint8", "RAS"]);
  assert.deepEqual(openIgtPixelValues(image), Uint8Array.from({ length: 12 }, (_, i) => i));
  assert.deepEqual([volume.size, volume.scalarName, volume.coordinateSystem], [[4, 3, 2], "int16", "LPS"]);
  assert.deepEqual(volume.subvolume, { offset: [0, 0, 0], size: [4, 3, 2] });
  assert.deepEqual(openIgtPixelValues(volume), Int16Array.from({ length: 24 }, (_, i) => i - 12));
  assert.deepEqual([...volume.matrixColumnTriplets], [2, 0, 0, 0, 3, 0, 0, 0, 4, 13, 23, 32]);
  assert.equal(volume.extended.messageId, 42);
  const text = new TextDecoder();
  assert.deepEqual(
    volume.extended.metadata.map(({ key, encoding, valueBytes }) => [key, encoding, text.decode(valueBytes)]),
    [["source", 3, "synthetic"], ["label", 3, "voxel volume"]],
  );
  for (const bytes of [volume.pixelBytes, volume.extended.metadata[1].valueBytes]) {
    assert.equal(bytes.buffer, volume.raw.buffer);
  }
  assert.deepEqual([...pose.matrixColumnTriplets], [1, 0, 0, 0, 1, 0, 0, 0, 1, -2, 3.5, 7]);
  assert.deepEqual(opaque.content, Uint8Array.of(0, 3, 0, 7, ...Buffer.from("fixture")));
  assert.equal(link.closed, true);
  assert.equal(link.stats().pendingBytes, 0);
  assert.deepEqual(await link.close(), { forced: false });
  assert.deepEqual(await exited, [0, null]);

  console.log(JSON.stringify({
    peer: "pyigtl",
    version,
    synthetic: true,
    transport: "loopback TCP",
    frames: messages.map(({ header }) => ({ type: header.type, headerVersion: header.version })),
    imageValues: [image.valueCount, volume.valueCount],
    metadataEncodings: volume.extended.metadata.map(({ encoding }) => encoding),
    gracefulClose: true,
  }));
} finally {
  output.close();
  try {
    await link?.close();
  } finally {
    if (peer.exitCode === null && peer.signalCode === null) peer.kill();
    await exited.catch(() => {});
  }
}
