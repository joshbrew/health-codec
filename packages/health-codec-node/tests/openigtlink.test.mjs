import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:net";
import { readFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import { Worker } from "node:worker_threads";
import { connectOpenIgtLink } from "../src/openigtlink.mjs";
import { openIgtPixelValues } from "health-codec/clinical/openigtlink";
const vectors = JSON.parse(
    await readFile(
      new URL(
        "../../health-codec/tests/fixtures/openigtlink-vectors.json",
        import.meta.url,
      ),
      "utf8",
    ),
  ).vectors,
  wire = Uint8Array.from(Buffer.from(vectors[0].wire, "base64"));
async function serve(t, handler) {
  const sockets = new Set(),
    server = createServer((s) => {
      sockets.add(s);
      s.on("error", () => {});
      s.once("close", () => sockets.delete(s));
      handler(s);
    });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  t.after(async () => {
    for (const s of sockets) s.destroy();
    await new Promise((resolve) => server.close(resolve));
  });
  return { port: server.address().port };
}
async function open(t, f, options = {}) {
  const link = await connectOpenIgtLink({
    host: "127.0.0.1",
    port: f.port,
    ...options,
  });
  t.after(() => link.close());
  return link;
}

test("actual fragmented/coalesced TCP frames preserve ordered native images and finite EOF", async (t) => {
  const f = await serve(t, async (s) => {
      s.write(wire.subarray(0, 17));
      await delay(5);
      s.end(Buffer.concat([wire.subarray(17), wire]));
    }),
    link = await open(t, f),
    messages = [];
  for await (const reading of link.messages) messages.push(reading);
  assert.equal(messages.length, 2);
  for (const r of messages) {
    assert.deepEqual(r.message.raw, wire);
    assert.deepEqual([...openIgtPixelValues(r.message)], vectors[0].expected);
    assert.ok(Number.isFinite(r.readTimeMs));
  }
  assert.equal(link.closed, true);
  assert.deepEqual(await link.close(), { forced: false });
  assert.equal(link.stats().capacityBytes, 58);
});
test("no automatic GET/STT/control writes or eager parsing; consumer pauses do not consume deadlines", async (t) => {
  let remote,
    writes = 0;
  const f = await serve(t, (s) => {
      remote = s;
      s.on("data", (b) => {
        writes += b.length;
      });
      s.write(wire);
    }),
    link = await open(t, f, { readTimeoutMs: 25, frameTimeoutMs: 25 });
  await delay(60);
  assert.equal(link.stats().pendingBytes, 0);
  assert.equal(link.closed, false);
  assert.equal((await link.messages.next()).value.message.kind, "image");
  remote.write(wire);
  await delay(60);
  assert.equal(link.closed, false);
  assert.equal((await link.messages.next()).value.message.kind, "image");
  assert.equal(writes, 0);
  await link.messages.return();
});
test("one pending next is enforced and close cancels the active read with confirmed native cleanup", async (t) => {
  const f = await serve(t, () => {}),
    link = await open(t, f),
    pending = assert.rejects(link.messages.next(), { code: "closed" });
  await assert.rejects(link.messages.next(), { code: "busy" });
  assert.deepEqual(await link.close(), { forced: false });
  await pending;
  assert.deepEqual(await link.close(), { forced: false });
});
test("explicit close fences already received messages held behind a paused consumer", async (t) => {
  const f = await serve(t, (s) => s.write(Buffer.concat([wire, wire]))),
    link = await open(t, f);
  assert.equal((await link.messages.next()).value.message.kind, "image");
  await link.close();
  await assert.rejects(link.messages.next(), { code: "closed" });
});
test("CRC damage preserves prior complete packets and fails without reconnecting or dropping the error", async (t) => {
  const bad = wire.slice();
  bad[bad.length - 1] ^= 1;
  const f = await serve(t, (s) => s.write(Buffer.concat([wire, bad]))),
    link = await open(t, f);
  assert.deepEqual((await link.messages.next()).value.message.raw, wire);
  await assert.rejects(link.messages.next(), { code: "checksum" });
  assert.equal(link.closed, true);
});
test("partial header/body EOF is explicit truncation while an empty stream is finite", async (t) => {
  for (const prefix of [0, 20, 60]) {
    const f = await serve(t, (s) => s.end(wire.subarray(0, prefix))),
      link = await open(t, f);
    if (prefix)
      await assert.rejects(link.messages.next(), { code: "truncated" });
    else assert.equal((await link.messages.next()).done, true);
  }
});
test("partial-message cumulative active wait stops slow-trickle acquisition", async (t) => {
  const f = await serve(t, (s) => {
      s.write(wire.subarray(0, 1));
      let offset = 1;
      const timer = setInterval(() => {
        if (offset < wire.length) s.write(wire.subarray(offset, ++offset));
      }, 15);
      s.once("close", () => clearInterval(timer));
    }),
    link = await open(t, f, { frameTimeoutMs: 60, readTimeoutMs: 200 });
  await assert.rejects(link.messages.next(), { code: "deadline" });
  assert.equal(link.closed, true);
});
test("abort fences buffered images and cancels pending reads without continuing capture", async (t) => {
  for (const buffered of [false, true]) {
    const c = new AbortController(),
      f = await serve(t, (s) => {
        if (buffered) s.write(Buffer.concat([wire, wire]));
      }),
      link = await open(t, f, { signal: c.signal });
    if (buffered) await link.messages.next();
    const pending = buffered
      ? undefined
      : assert.rejects(link.messages.next(), { code: "aborted" });
    c.abort();
    if (pending) await pending;
    else await assert.rejects(link.messages.next(), { code: "aborted" });
    await link.close();
  }
});
test("uint64 body cap rejects a huge advertised allocation and error messages contain no native device name", async (t) => {
  const b = wire.slice(0, 58);
  new DataView(b.buffer).setBigUint64(42, 1n << 60n);
  const f = await serve(t, (s) => s.write(b)),
    link = await open(t, f);
  await assert.rejects(
    link.messages.next(),
    (e) => e.code === "capacity" && !e.message.includes("SyntheticOnly"),
  );
  assert.equal(link.stats().capacityBytes, 58);
});
test("aborting a paused consumer releases its allocated partial-image buffer without another read", async (t) => {
  const header = wire.slice(0, 58);
  new DataView(header.buffer).setBigUint64(42, 2097152n);
  const c = new AbortController(),
    f = await serve(t, (s) => s.write(Buffer.concat([wire, header]))),
    link = await open(t, f, { signal: c.signal });
  await link.messages.next();
  assert.ok(link.stats().capacityBytes >= 2097152);
  c.abort();
  assert.equal(link.stats().capacityBytes, 58);
  await link.close();
});
test("invalid bounds,hostnames and pre-aborted setup fail without opening a TCP peer", async (t) => {
  let calls = 0;
  const f = await serve(t, () => {
      calls++;
    }),
    c = new AbortController();
  c.abort();
  for (const options of [
    { host: "not-an-IP", port: f.port },
    { host: "127.0.0.1", port: f.port, maxBodyBytes: -1 },
    { host: "127.0.0.1", port: f.port, signal: c.signal },
  ])
    await assert.rejects(connectOpenIgtLink(options), (e) =>
      ["input", "aborted"].includes(e.code),
    );
  await delay(20);
  assert.equal(calls, 0);
});
test("real Node worker owns TCP/image decoding and transfers exact wire/pixel arrays", async (t) => {
  const f = await serve(t, (s) => s.end(wire)),
    worker = new Worker(
      new URL("./openigtlink-worker-fixture.mjs", import.meta.url),
      { workerData: { port: f.port } },
    );
  t.after(() => worker.terminate());
  const result = await new Promise((resolve, reject) => {
    worker.once("message", resolve);
    worker.once("error", reject);
  });
  assert.deepEqual(result.raw, wire);
  assert.deepEqual([...result.pixels], vectors[0].expected);
  assert.ok(result.threadId > 0);
});
