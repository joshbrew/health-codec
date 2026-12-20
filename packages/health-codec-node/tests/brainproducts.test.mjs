import test from "node:test";
import assert from "node:assert/strict";
import net from "node:net";
import { readFile } from "node:fs/promises";
import { openTcpPort } from "../src/ports.mjs";
import { connectRda } from "health-codec/local/brainproducts";
import { verifyBrainProducts } from "./brainproducts-proof.mjs";
const reference = JSON.parse(
    await readFile(
      new URL(
        "../../health-codec/tests/fixtures/rda-reference.json",
        import.meta.url,
      ),
      "utf8",
    ),
  ),
  vectors = reference.vectors;
const source = {
  targetUserId: "fixture-owner",
  connectionId: "rda-tcp",
  deviceId: "selected-recorder",
  transport: "tcp",
};
async function peer(t, send) {
  const sockets = new Set(),
    server = net.createServer((s) => {
      sockets.add(s);
      s.on("error", () => {});
      s.on("close", () => sockets.delete(s));
      send(s);
    });
  await new Promise((r, j) => {
    server.once("error", j);
    server.listen(0, "127.0.0.1", r);
  });
  t.after(async () => {
    for (const s of sockets) s.destroy();
    await new Promise((r) => server.close(r));
  });
  return (signal) =>
    openTcpPort({
      host: "127.0.0.1",
      port: server.address().port,
      signal,
      readTimeoutMs: null,
    });
}
test(
  "RDA actual fragmented TCP → acquisition module worker → authenticated HTTP/common typed getters",
  { timeout: 10000 },
  () => verifyBrainProducts(vectors),
);
test(
  "RDA signed16 fragmented TCP → worker HTTP preserves native Int16Array and pinned format",
  { timeout: 10000 },
  () => verifyBrainProducts(reference.int16Vectors, "int16"),
);
test("actual passive int16 TCP preserves all independently generated channel layouts and clean Stop", async (t) => {
  for (const vector of reference.int16Vectors) {
    const openPort = await peer(t, (s) => s.write(Uint8Array.from(vector.raw))),
      c = await connectRda({ format: "int16", source, openPort });
    assert.equal(c.format, "int16");
    assert.equal((await c.read()).packet.kind, "start");
    const data = (await c.read()).packet;
    assert(data.samples instanceof Int16Array);
    assert.deepEqual([...data.samples], vector.samples);
    assert.equal((await c.read()).packet.continuity.kind, "contiguous");
    assert.equal((await c.read()).packet.kind, "stop");
    assert.equal((await c.close()).forced, false);
  }
});
test("actual paused TCP parser consumes all independently generated channel layouts without an SDK", async (t) => {
  for (const vector of vectors) {
    const openPort = await peer(t, (s) => s.write(Uint8Array.from(vector.raw))),
      c = await connectRda({ source, openPort });
    assert.equal((await c.read()).packet.kind, "start");
    assert.deepEqual([...(await c.read()).packet.samples], vector.samples);
    assert.equal((await c.read()).packet.continuity.kind, "contiguous");
    assert.equal((await c.read()).packet.kind, "stop");
    assert.equal(c.metadata(), undefined);
    assert.equal((await c.close()).forced, false);
  }
});
test("truncated TCP EOF is a visible failure with retained partial-byte close evidence", async (t) => {
  const openPort = await peer(t, (s) =>
      s.end(Uint8Array.from(vectors[0].raw.slice(0, 30))),
    ),
    c = await connectRda({ source, openPort, timeoutMs: 1000 });
  await assert.rejects(c.read(), (e) => e.code === "closed");
  const result = await c.close();
  assert.equal(result.partialBytes, 30);
  assert.equal(result.nativeAcquisitionStopped, false);
  assert.equal(result.forced, false);
});
test("idle TCP read cancellation closes only the selected source connection", async (t) => {
  const openPort = await peer(t, () => {}),
    a = new AbortController(),
    c = await connectRda({ source, openPort, signal: a.signal }),
    reading = c.read();
  setTimeout(() => a.abort(), 10);
  await assert.rejects(reading, (e) => e.code === "aborted");
  assert.equal((await c.close()).forced, false);
});
