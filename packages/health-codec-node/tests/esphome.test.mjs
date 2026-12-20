import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { connectEsphomeNative } from "../src/esphome.mjs";
import { createNoiseInitiator } from "../src/integrations/esphome/noise.mjs";
import { EsphomeNativeError as E } from "health-codec/local/esphome/native";
import { startEsphomePeer, fixturePsk } from "./esphome-test-peer.mjs";
const code = (c) => (e) => e instanceof E && e.code === c,
  vector = JSON.parse(
    await readFile(
      new URL("./esphome-noise-reference.json", import.meta.url),
      "utf8",
    ),
  );
async function open(t, scenario = "happy", extra = {}, mode = "noise") {
  const peer = await startEsphomePeer({ scenario, mode });
  t.after(() => peer.close());
  const c = await connectEsphomeNative({ ...peer.options, ...extra });
  t.after(() => c.close());
  return c;
}
test("Noise handshake/hash and both directional nonce sequences match independent noiseprotocol vectors", () => {
  const n = createNoiseInitiator(
    Buffer.from(vector.psk, "hex"),
    Buffer.from(vector.initiatorPrivate, "hex"),
  );
  assert.equal(n.start().toString("hex"), vector.first);
  const c = n.finish(Buffer.from(vector.second, "hex"));
  assert.equal(
    Buffer.from(c.handshakeHash).toString("hex"),
    vector.handshakeHash,
  );
  for (let i = 0; i < 3; i++) {
    assert.equal(
      c.encrypt(Buffer.from(vector.clear, "hex")).toString("hex"),
      vector.sent[i],
    );
    assert.equal(
      c.decrypt(Buffer.from(vector.received[i], "hex")).toString("hex"),
      vector.clear,
    );
  }
  c.close();
  assert.throws(() => c.encrypt(new Uint8Array()), code("closed"));
});
test("wrong handshake tag closes private keys and refuses another attempt", () => {
  const n = createNoiseInitiator(
    Buffer.from(vector.psk, "hex"),
    Buffer.from(vector.initiatorPrivate, "hex"),
  );
  n.start();
  const bad = Buffer.from(vector.second, "hex");
  bad[47] ^= 1;
  assert.throws(() => n.finish(bad), code("authentication"));
  assert.throws(
    () => n.finish(Buffer.from(vector.second, "hex")),
    code("closed"),
  );
});
test("transport nonce reuse/tampering is rejected by the independent cipher", () => {
  const n = createNoiseInitiator(
    Buffer.from(vector.psk, "hex"),
    Buffer.from(vector.initiatorPrivate, "hex"),
  );
  n.start();
  const c = n.finish(Buffer.from(vector.second, "hex"));
  c.decrypt(Buffer.from(vector.received[0], "hex"));
  assert.throws(
    () => c.decrypt(Buffer.from(vector.received[0], "hex")),
    code("authentication"),
  );
  assert.throws(
    () => c.decrypt(Buffer.from(vector.received[1], "hex")),
    code("closed"),
  );
});
for (const mode of ["noise", "plaintext"])
  test(
    mode + " actual TCP startup,typed data and exact raw wire/source labels",
    async (t) => {
      const c = await open(
        t,
        "happy",
        { expectedName: "fixture", expectedMac: "AA:BB:CC:DD:EE:FF" },
        mode,
      );
      assert.equal(c.peer.authenticated, mode === "noise");
      assert.equal(c.peer.hello.event.message.data.api_version_minor, 19);
      assert.equal(c.peer.deviceInfo.event.message.data.model, "test peer");
      await c.send("SubscribeStatesRequest", {});
      const r = await c.messages.next();
      assert.equal(r.value.event.name, "SensorStateResponse");
      assert.equal(r.value.event.message.data.state, 1.25);
      assert.equal(r.value.event.message.data.key, 0x89abcdef);
      assert.equal(r.value.source.targetUserId, "participant");
      assert.ok(Number.isFinite(r.value.receivedTimeMs));
      assert.equal(r.value.wireBytes[0], mode === "noise" ? 1 : 0);
      if (mode === "noise")
        assert.notDeepEqual(r.value.wireBytes, r.value.event.packet.bytes);
      const close = c.close();
      assert.equal(close, c.close());
      assert.deepEqual(await close, { forced: false, pendingRequests: 0 });
      assert.equal((await c.messages.next()).done, true);
    },
  );
test("one-byte-sized transport fragments still assemble encrypted native responses", async (t) => {
  const c = await open(t, "happy", { maxChunkBytes: 7 });
  await c.send("SubscribeStatesRequest", {});
  assert.equal((await c.messages.next()).value.event.message.data.state, 1.25);
});
test("native binary logs remain bytes with no UTF8 substitution", async (t) => {
  const c = await open(t);
  await c.send("SubscribeLogsRequest", { level: 6 });
  const r = (await c.messages.next()).value;
  assert.equal(r.event.name, "SubscribeLogsResponse");
  assert.deepEqual([...r.event.message.data.message], [255, 0, 108, 111, 103]);
});
test("peer ping is acknowledged before its record is delivered and acquisition continues", async (t) => {
  const c = await open(t, "peer-ping");
  await c.send("SubscribeStatesRequest", {});
  assert.equal((await c.messages.next()).value.event.name, "PingRequest");
  assert.equal(
    (await c.messages.next()).value.event.name,
    "SensorStateResponse",
  );
});
test("peer disconnect receives its native acknowledgement and closes cleanly", async (t) => {
  const c = await open(t, "peer-disconnect");
  await c.send("SubscribeStatesRequest", {});
  assert.equal((await c.messages.next()).value.event.name, "DisconnectRequest");
  assert.equal(c.closed, true);
  assert.equal(c.closeResult.forced, false);
});
for (const [scenario, expected] of [
  ["wrong-key", "authentication"],
  ["tamper-handshake", "authentication"],
  ["name-mismatch", "identity"],
  ["mac-mismatch", "identity"],
  ["bad-major", "unsupported"],
  ["plaintext-downgrade", "protocol"],
])
  test(
    "startup " +
      scenario +
      " fails closed with bounded cleanup and no fallback",
    async (t) => {
      const p = await startEsphomePeer({ scenario });
      t.after(() => p.close());
      await assert.rejects(
        () => connectEsphomeNative(p.options),
        (e) => code(expected)(e) && e.closeResult.forced === false,
      );
    },
  );
test("expected name mismatch rejects before any authenticated application messages", async (t) => {
  const p = await startEsphomePeer();
  t.after(() => p.close());
  await assert.rejects(
    () => connectEsphomeNative({ ...p.options, expectedName: "other" }),
    code("identity"),
  );
});
for (const [scenario, expected] of [
  ["tamper-data", "authentication"],
  ["truncated", "protocol"],
  ["client-direction", "protocol"],
])
  test(
    "inbound " + scenario + " closes instead of emitting a reading",
    async (t) => {
      const c = await open(t, scenario);
      await c.send("SubscribeStatesRequest", {});
      await assert.rejects(() => c.messages.next(), code(expected));
      assert.equal(c.closed, true);
      assert.equal((await c.close()).forced, false);
    },
  );
test("replayed authenticated data fails on its next expected nonce", async (t) => {
  const c = await open(t, "replay");
  await c.send("SubscribeStatesRequest", {});
  assert.equal(
    (await c.messages.next()).value.event.name,
    "SensorStateResponse",
  );
  await assert.rejects(() => c.messages.next(), code("authentication"));
});
test("unknown future message types remain opaque and owned", async (t) => {
  const c = await open(t, "unknown");
  await c.send("SubscribeStatesRequest", {});
  const r = (await c.messages.next()).value;
  assert.equal(r.event.kind, "unknown");
  assert.equal(r.event.type, 65535);
  assert.deepEqual([...r.event.packet.payload], [0, 255]);
});
test("startup and partial-frame waiting have separate bounded deadlines", async (t) => {
  const p = await startEsphomePeer({ scenario: "startup-delay" });
  t.after(() => p.close());
  await assert.rejects(
    () => connectEsphomeNative({ ...p.options, startupTimeoutMs: 10 }),
    code("deadline"),
  );
  const c = await open(t, "frame-delay", { frameTimeoutMs: 10 });
  await c.send("SubscribeStatesRequest", {});
  await assert.rejects(() => c.messages.next(), code("deadline"));
});
test("active read deadline closes idle acquisition;null permits host-controlled waiting", async (t) => {
  const c = await open(t, "happy", { readTimeoutMs: 10 });
  await assert.rejects(() => c.messages.next(), code("deadline"));
  const a = new AbortController(),
    d = await open(t, "happy", { readTimeoutMs: null, signal: a.signal }),
    read = d.messages.next();
  a.abort();
  await assert.rejects(() => read, code("closed"));
  assert.equal(d.closed, true);
});
test("one outstanding cursor read;bounded write queue rejects excess before consuming a nonce", async (t) => {
  const c = await open(t, "happy", { maxPendingWrites: 1 });
  const first = c.send("PingRequest", {});
  await assert.rejects(() => c.send("PingRequest", {}), code("capacity"));
  await first;
  const read = c.messages.next();
  await assert.rejects(() => c.messages.next(), code("input"));
  assert.equal((await read).value.event.name, "PingResponse");
  await c.send("SubscribeStatesRequest", {});
  assert.equal(
    (await c.messages.next()).value.event.name,
    "SensorStateResponse",
  );
});
test("invalid outgoing direction and removed password workflow reject without closing the valid session", async (t) => {
  const c = await open(t);
  await assert.rejects(
    () => c.send("SensorStateResponse", { state: 1 }),
    code("input"),
  );
  await assert.rejects(
    () => c.send("AuthenticationRequest", { password: "fixture" }),
    code("unsupported"),
  );
  await c.send("PingRequest", {});
  assert.equal((await c.messages.next()).value.event.name, "PingResponse");
});
test("close publishes ownership before native abort reentry and pending work cannot reopen it", async (t) => {
  const c = await open(t),
    socket = c.api.port.api.socket();
  let nested;
  socket.once("close", () => (nested = c.close()));
  const read = c.messages.next(),
    closing = c.close();
  await assert.rejects(() => read, code("closed"));
  assert.equal(await closing, await nested);
  assert.equal(c.stats().retainedChunkBytes, 0);
  assert.equal(c.stats().pendingWrites, 0);
});
test("input validation rejects credentials/accessors/unsupported modes before opening sockets", async () => {
  const base = {
    host: "127.0.0.1",
    targetUserId: "p",
    connectionId: "c",
    encryption: { mode: "noise", psk: fixturePsk },
  };
  for (const extra of [
    { host: "example.com" },
    { encryption: { mode: "noise", psk: new Uint8Array(32) } },
    { encryption: { mode: "noise", psk: "bad" } },
    { encryption: { mode: "plaintext" } },
    {
      host: "8.8.8.8",
      encryption: { mode: "plaintext", allowInsecureLocal: true },
    },
    { maxChunkBytes: 0 },
    { unknown: true },
  ])
    await assert.rejects(
      () => connectEsphomeNative({ ...base, ...extra }),
      code("input"),
    );
  let called = false;
  await assert.rejects(
    () =>
      connectEsphomeNative({
        ...base,
        get expectedName() {
          called = true;
          return "fixture";
        },
      }),
    code("input"),
  );
  assert.equal(called, false);
});
test("PSK caller bytes stay unchanged and secrets are absent from readings/errors/stats", async (t) => {
  const psk = new Uint8Array(fixturePsk),
    c = await open(t, "happy", { encryption: { mode: "noise", psk } });
  assert.deepEqual(psk, fixturePsk);
  assert.equal(
    JSON.stringify(c.stats()).includes(Buffer.from(psk).toString("base64")),
    false,
  );
  assert.equal(c.peer.encryption, undefined);
});
test("coalesced streams yield to timers while preserving every native record", async (t) => {
  const c = await open(t, "flood");
  await c.send("SubscribeStatesRequest", {});
  let yielded = false;
  setTimeout(() => (yielded = true), 0);
  for (let i = 0; i < 256; i++)
    assert.equal(
      (await c.messages.next()).value.event.name,
      "SensorStateResponse",
    );
  assert.equal(yielded, true);
});
test("fresh sessions use independent random X25519 ephemeral keys", () => {
  const a = createNoiseInitiator(fixturePsk),
    b = createNoiseInitiator(fixturePsk);
  assert.notDeepEqual(a.start(), b.start());
  a.close();
  b.close();
});
test("maximum65535-byte encrypted frame is assembled across TCP chunks without truncating native binary logs", async (t) => {
  const c = await open(t, "large-log");
  await c.send("SubscribeLogsRequest", { level: 6 });
  const r = (await c.messages.next()).value;
  assert.equal(r.wireBytes.length, 65538);
  assert.equal(r.event.message.data.message.length, 65509);
  assert.equal(r.event.message.data.message.at(-1), 255);
});
for (const [scenario, expected] of [
  ["huge-hello", "capacity"],
  ["missing-mac", "protocol"],
])
  test(
    "handshake " + scenario + " rejects before native session setup",
    async (t) => {
      const p = await startEsphomePeer({ scenario });
      t.after(() => p.close());
      await assert.rejects(
        () => connectEsphomeNative(p.options),
        code(expected),
      );
    },
  );
test("lifetime abort during startup yields one acknowledged cleanup receipt", async (t) => {
  const p = await startEsphomePeer({ scenario: "startup-delay" });
  t.after(() => p.close());
  const abort = new AbortController(),
    pending = connectEsphomeNative({ ...p.options, signal: abort.signal });
  setTimeout(() => abort.abort(), 10);
  await assert.rejects(
    () => pending,
    (e) => code("closed")(e) && e.closeResult.forced === false,
  );
});
test("iterator return owns pending read cancellation and idempotent close", async (t) => {
  const c = await open(t, "happy", { readTimeoutMs: null }),
    pending = c.messages.next();
  const returned = c.messages.return();
  await assert.rejects(() => pending, code("closed"));
  assert.equal((await returned).done, true);
  assert.equal((await c.close()).forced, false);
});
test("pre-aborted and malformed key inputs never initiate a socket", async () => {
  const a = new AbortController();
  a.abort();
  const base = {
    host: "127.0.0.1",
    targetUserId: "p",
    connectionId: "c",
    encryption: { mode: "noise", psk: fixturePsk },
  };
  await assert.rejects(
    () => connectEsphomeNative({ ...base, signal: a.signal }),
    code("closed"),
  );
  for (const psk of [
    Buffer.from(fixturePsk).toString("base64") + "\n",
    new Uint8Array(31),
    new Uint8Array(new SharedArrayBuffer(32)),
  ])
    await assert.rejects(
      () =>
        connectEsphomeNative({ ...base, encryption: { mode: "noise", psk } }),
      code("input"),
    );
});
test("valid early server requests retain their original record until startup finishes", async (t) => {
  const c = await open(t, "early-time");
  assert.equal(c.stats().startupBufferedMessages, 1);
  const record = (await c.messages.next()).value;
  assert.equal(record.event.name, "GetTimeRequest");
  assert.equal(c.stats().startupBufferedBytes, 0);
  await c.send("GetTimeResponse", { epoch_seconds: 0 });
  await c.send("SubscribeStatesRequest", {});
  assert.equal(
    (await c.messages.next()).value.event.name,
    "SensorStateResponse",
  );
});
test("excess early server messages close within a bounded startup buffer", async (t) => {
  const p = await startEsphomePeer({ scenario: "early-overflow" });
  t.after(() => p.close());
  await assert.rejects(() => connectEsphomeNative(p.options), code("capacity"));
});
