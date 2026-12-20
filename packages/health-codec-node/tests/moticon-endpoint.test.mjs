import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:net";
import { createHealthApi } from "health-codec/api";
import {
  openMoticonEndpointTcpPort,
  createMoticonEndpointNode,
  moticonEndpointDeviceNode,
} from "health-codec-node/moticon/endpoint";
import {
  frame,
  options,
  source,
  phone,
  destroy,
  until,
} from "./moticon-endpoint-fixture.mjs";
const code = (c) => (e) => e.code === c;
const binding = { ...options.tcp, timeoutMs: 1000 };
test("explicit matching peer port selects the authorized source", async () => {
  const reservation = createServer();
  await new Promise((resolve, reject) => {
    reservation.once("error", reject);
    reservation.listen(0, "127.0.0.1", resolve);
  });
  const sourcePort = reservation.address().port;
  await new Promise((resolve) => reservation.close(resolve));
  const p = openMoticonEndpointTcpPort({
    ...binding,
    remote: { address: "127.0.0.1", port: sourcePort },
  });
  let s;
  try {
    await p.ready;
    s = await phone(p.address().port, { localPort: sourcePort });
    s.write(frame([5]));
    assert.deepEqual((await p.read()).bytes, frame([5]));
    assert.equal(p.stats().peer.port, sourcePort);
  } finally {
    await p.close();
    await destroy(s);
  }
});
test("common cursor drains a maximum payload and coalesced empty envelope after phone FIN", async () => {
  const definition = moticonEndpointDeviceNode(
    { activity: true },
    { ...options, maxChunkBytes: 1024 },
  );
  const d = createHealthApi({ insole: definition }).device("insole");
  let s;
  try {
    await d.start({});
    s = await phone(d.api.connection().tcp().address().port);
    const expected = new Uint8Array(65535);
    for (let i = 0; i < expected.length; i++) expected[i] = i % 251;
    s.end(Buffer.concat([frame(expected), frame()]));
    const a = await d.getActivity();
    assert.equal(a.status, "ok");
    assert.deepEqual(a.raw.frame.payload, expected);
    const b = await d.getActivity();
    assert.equal(b.status, "ok");
    assert.equal(b.raw.frame.length, 0);
    assert.equal(b.raw.receivedPacketIndex, 1);
    assert.notEqual((await d.getActivity()).status, "ok");
  } finally {
    await d.disconnect();
    await destroy(s);
  }
});
test("TCP listener is read-only,ready means bound;idle source has no reads or writes", async () => {
  const c = await createMoticonEndpointNode(options);
  let s;
  try {
    assert.equal(c.tcp().stats().connected, false);
    assert.equal(c.metadata().schema, "not-provided");
    s = await phone(c.tcp().address().port);
    await until(() => c.tcp().stats().connected);
    assert.equal(c.tcp().stats().deliveredBytes, 0);
    assert.equal("write" in c.tcp(), false);
    assert.equal("startRecording" in c, false);
  } finally {
    assert.deepEqual(await c.close(), {
      forced: false,
      portClosed: true,
      partialBytes: 0,
      nativeAcquisitionStopped: false,
    });
    await destroy(s);
  }
});
test("fragmented prefix/body and coalesced metadata/empty/sensor-opaque envelopes retain exact native bytes", async () => {
  const c = await createMoticonEndpointNode({ ...options, maxChunkBytes: 1 });
  let s;
  try {
    s = await phone(c.tcp().address().port);
    const expected = [frame([8, 1]), frame(), frame([255, 128, 0, 7])];
    s.write(Buffer.concat(expected));
    for (let i = 0; i < expected.length; i++) {
      const r = await c.read();
      assert.deepEqual(r.frame.raw, expected[i]);
      assert.equal(r.frame.payload.buffer, r.frame.raw.buffer);
      assert.equal(r.receivedPacketIndex, i);
      assert.equal(r.source.connectionId, source.connectionId);
      assert.ok(Number.isFinite(r.receivedTimeMs));
    }
    assert.equal(
      c.tcp().stats().deliveredBytes,
      expected.reduce((n, b) => n + b.length, 0),
    );
  } finally {
    await c.close();
    await destroy(s);
  }
});
test("no demand drains no JS chunks;one chunk may contain several future envelopes", async () => {
  const c = await createMoticonEndpointNode(options);
  let s;
  try {
    s = await phone(c.tcp().address().port);
    s.write(Buffer.concat([frame([1]), frame([2])]));
    await until(() => c.tcp().stats().bufferedBytes > 0);
    assert.equal(c.tcp().stats().deliveredChunks, 0);
    await c.read();
    assert.equal(c.stats().messages, 1);
    await c.read();
    assert.equal(c.stats().messages, 2);
    assert.equal(c.tcp().stats().deliveredChunks, 1);
  } finally {
    await c.close();
    await destroy(s);
  }
});
test("single read reserves during peer wait;close settles pending read and is idempotent", async () => {
  const p = openMoticonEndpointTcpPort(binding);
  await p.ready;
  const read = p.read();
  await assert.rejects(p.read(), code("busy"));
  const a = p.close();
  assert.equal(a, p.close());
  assert.equal((await a).forced, false);
  await assert.rejects(read, code("closed"));
  assert.equal(p.closed, true);
});
test("peer source-port mismatch is rejected before any bytes", async () => {
  const p = openMoticonEndpointTcpPort({
    ...binding,
    remote: { address: "127.0.0.1", port: 1 },
  });
  let s;
  try {
    await p.ready;
    s = await phone(p.address().port);
    const done = new Promise((resolve) => s.once("close", resolve));
    s.write(frame([9]));
    await done;
    assert.equal(p.stats().rejectedPeers, 1);
    assert.equal(p.stats().deliveredBytes, 0);
    assert.equal(p.stats().peer, null);
  } finally {
    await p.close();
    await destroy(s);
  }
});
test("wrong peer address rejects;selected connection is never replaced by a second matching peer", async () => {
  const p = openMoticonEndpointTcpPort(binding);
  let a, b, wrong;
  try {
    await p.ready;
    wrong = await phone(p.address().port, { localAddress: "127.0.0.2" });
    await until(() => p.stats().rejectedPeers === 1);
    a = await phone(p.address().port);
    await until(() => p.stats().connected);
    const selected = p.stats().peer;
    b = await phone(p.address().port);
    await until(() => p.stats().rejectedPeers === 2);
    assert.deepEqual(p.stats().peer, selected);
    a.write(frame([6]));
    assert.deepEqual((await p.read()).bytes, frame([6]));
    await destroy(a);
    await assert.rejects(p.read(), code("closed"));
    assert.equal(p.closed, true);
  } finally {
    await p.close();
    await Promise.all([a, b, wrong].map(destroy));
  }
});
test("read deadline without a phone closes listener;port can be rebound after acknowledged close", async () => {
  const c = await createMoticonEndpointNode({ ...options, timeoutMs: 40 });
  const address = c.tcp().address();
  await assert.rejects(c.read(), code("deadline"));
  assert.equal((await c.close()).forced, false);
  const p = openMoticonEndpointTcpPort({ ...binding, localPort: address.port });
  try {
    await p.ready;
  } finally {
    assert.equal((await p.close()).forced, false);
  }
});
test("abort during active read settles I/O and closes all native resources", async () => {
  const ac = new AbortController(),
    c = await createMoticonEndpointNode({ ...options, signal: ac.signal });
  let s;
  try {
    s = await phone(c.tcp().address().port);
    const r = c.read();
    ac.abort();
    await assert.rejects(r, code("aborted"));
    assert.equal((await c.close()).forced, false);
    assert.equal(c.stats().workspaceBytes, 0);
  } finally {
    await c.close();
    await destroy(s);
  }
});
test("pre-aborted setup opens no listener and invalid options fail before I/O", async () => {
  const ac = new AbortController();
  ac.abort();
  assert.throws(
    () => openMoticonEndpointTcpPort({ ...binding, signal: ac.signal }),
    code("aborted"),
  );
  for (const o of [
    { ...binding, localAddress: "localhost" },
    { ...binding, localPort: -1 },
    { ...binding, remote: { address: "::1" } },
    { ...binding, maxChunkBytes: 0 },
    { ...binding, maxBufferedBytes: 65535 },
    { ...binding, remote: { address: "127.0.0.1", extra: true } },
    { ...binding, timeoutMs: 0 },
    { ...binding, closeTimeoutMs: 30001 },
  ])
    assert.throws(() => openMoticonEndpointTcpPort(o), code("input"));
  let invoked = false;
  const o = { ...binding };
  Object.defineProperty(o, "remote", {
    enumerable: true,
    get() {
      invoked = true;
    },
  });
  assert.throws(() => openMoticonEndpointTcpPort(o), code("input"));
  assert.equal(invoked, false);
});
test("bind conflict is terminal and sanitized;original listener stays usable", async () => {
  const a = openMoticonEndpointTcpPort(binding);
  await a.ready;
  const b = openMoticonEndpointTcpPort({
    ...binding,
    localPort: a.address().port,
  });
  try {
    await assert.rejects(b.ready, code("transport"));
    assert.equal((await b.close()).forced, false);
    assert.equal(a.closed, false);
  } finally {
    await a.close();
    await b.close();
  }
});
test("immediate close before listening waits for native completion and does not leak a late bind", async () => {
  for (let i = 0; i < 12; i++) {
    const p = openMoticonEndpointTcpPort(binding);
    const r = await p.close();
    assert.equal(r.forced, false);
    await assert.rejects(p.ready, code("closed"));
    assert.equal(p.stats().listening, false);
  }
});
test("partial envelope EOF is terminal with a partial-byte receipt and no acquisition-stop claim", async () => {
  const c = await createMoticonEndpointNode(options);
  let s;
  try {
    s = await phone(c.tcp().address().port);
    const read = c.read();
    s.end(Uint8Array.of(0, 4, 8));
    await assert.rejects(read, code("closed"));
    const receipt = await c.close();
    assert.equal(receipt.partialBytes, 3);
    assert.equal(receipt.nativeAcquisitionStopped, false);
    assert.equal(receipt.forced, false);
  } finally {
    await c.close();
    await destroy(s);
  }
});
test("payload cap fails closed;never guesses a protobuf schema or consumes setup messages", async () => {
  const c = await createMoticonEndpointNode({ ...options, maxMessageBytes: 1 });
  let s;
  try {
    s = await phone(c.tcp().address().port);
    s.write(frame([8, 1]));
    await assert.rejects(c.read(), code("capacity"));
    assert.equal(c.closed, true);
    assert.equal((await c.close()).forced, false);
  } finally {
    await c.close();
    await destroy(s);
  }
});
test("common registration snapshots nested host policy;profile consumes none and raw activity/native types are retained", async () => {
  const o = structuredClone(options),
    definition = moticonEndpointDeviceNode(
      { profile: true, activity: true },
      o,
    );
  o.tcp.remote.address = "127.0.0.2";
  o.source.targetUserId = "changed";
  const d = createHealthApi({ insole: definition }).device("insole");
  let s;
  try {
    await assert.rejects(d.start({ tcp: { localPort: 9999 } }));
    await d.start({});
    assert.equal((await d.getProfile()).data.profile.schema, "not-provided");
    assert.equal(d.api.connection().tcp().stats().deliveredBytes, 0);
    s = await phone(d.api.connection().tcp().address().port);
    s.write(frame([255, 7]));
    const r = await d.getActivity();
    assert.equal(r.status, "ok");
    assert.equal(r.raw, r.data.activity);
    assert.equal(r.raw.source.targetUserId, source.targetUserId);
    assert.deepEqual(r.raw.frame.payload, Uint8Array.of(255, 7));
    assert.equal((await d.getPressure()).status, "unsupported");
  } finally {
    await d.disconnect();
    await destroy(s);
  }
});
