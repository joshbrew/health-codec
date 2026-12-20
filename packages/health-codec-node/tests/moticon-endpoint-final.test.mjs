import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createHealthApi } from "health-codec/api";
import {
  openMoticonEndpointTcpPort,
  createMoticonEndpointNode,
  moticonEndpointDeviceNode,
} from "health-codec-node/moticon/endpoint";
import {
  frame,
  options,
  phone,
  destroy,
  until,
} from "./moticon-endpoint-fixture.mjs";
import { proveMoticonEndpointShutdown } from "./moticon-endpoint-shutdown-proof.mjs";
const code = (c) => (e) => e.code === c;
const binding = { ...options.tcp, timeoutMs: 1000, closeTimeoutMs: 100 };
test(
  "actual server-worker shutdown settles a pending read and releases the fixed listener port",
  { timeout: 15000 },
  proveMoticonEndpointShutdown,
);
test("close before a failed bind acknowledges native completion rather than timing out", async () => {
  const first = openMoticonEndpointTcpPort(binding);
  await first.ready;
  const second = openMoticonEndpointTcpPort({
    ...binding,
    localPort: first.address().port,
  });
  try {
    const stopped = second.close();
    await assert.rejects(second.ready, code("closed"));
    assert.equal((await stopped).forced, false);
    assert.equal(second.stats().listening, false);
    assert.equal(first.closed, false);
  } finally {
    await first.close();
    await second.close();
  }
});
test("IPv6 expanded literal policy selects the same canonical loopback peer", async () => {
  const p = openMoticonEndpointTcpPort({
    localAddress: "0:0:0:0:0:0:0:1",
    localPort: 0,
    remote: { address: "0:0:0:0:0:0:0:1" },
    timeoutMs: 1000,
  });
  let s;
  try {
    await p.ready;
    s = await phone(p.address().port, { host: "::1" });
    s.write(frame([255, 8]));
    assert.deepEqual((await p.read()).bytes, frame([255, 8]));
    assert.equal(p.stats().peer.address, "::1");
    assert.equal(p.stats().rejectedPeers, 0);
  } finally {
    assert.equal((await p.close()).forced, false);
    await destroy(s);
  }
});
test("idle abort closes a buffered phone and frees the decoder without pulling bytes", async () => {
  const ac = new AbortController(),
    c = await createMoticonEndpointNode({ ...options, signal: ac.signal });
  let s;
  try {
    s = await phone(c.tcp().address().port);
    s.write(frame([1, 2, 3]));
    await until(() => c.tcp().stats().bufferedBytes > 0);
    assert.equal(c.tcp().stats().deliveredChunks, 0);
    ac.abort();
    const receipt = await c.close();
    assert.equal(receipt.forced, false);
    assert.equal(c.stats().workspaceBytes, 0);
    assert.equal(c.tcp().stats().listening, false);
    assert.equal(c.tcp().stats().bufferedBytes, 0);
    assert.equal(receipt.nativeAcquisitionStopped, false);
  } finally {
    await c.close();
    await destroy(s);
  }
});
test(
  "slow consumer applies backpressure and drains 4096 synthetic envelopes through FIN without byte loss",
  { timeout: 15000 },
  async () => {
    const c = await createMoticonEndpointNode({
      ...options,
      tcp: { ...options.tcp, maxBufferedBytes: 65536 },
      maxChunkBytes: 4096,
      timeoutMs: 3000,
    });
    let s;
    const expectedHash = createHash("sha256"),
      actualHash = createHash("sha256"),
      frames = [];
    for (let i = 0; i < 4096; i++) {
      const payload = Uint8Array.from(
          { length: i % 241 },
          (_, j) => (i * 17 + j) % 256,
        ),
        bytes = frame(payload);
      frames.push(bytes);
      expectedHash.update(bytes);
    }
    const bytes = Buffer.concat(frames);
    let peak = 0;
    try {
      s = await phone(c.tcp().address().port);
      s.end(bytes);
      await until(() => c.tcp().stats().bufferedBytes > 0);
      await new Promise((r) => setTimeout(r, 25));
      assert.equal(c.tcp().stats().deliveredChunks, 0);
      assert.ok(c.tcp().stats().bufferedBytes <= 65536);
      for (let i = 0; i < frames.length; i++) {
        const r = await c.read();
        assert.equal(r.receivedPacketIndex, i);
        assert.deepEqual(r.frame.raw, frames[i]);
        actualHash.update(r.frame.raw);
        peak = Math.max(peak, c.tcp().stats().bufferedBytes);
        if (i % 512 === 0) await new Promise((r) => setTimeout(r, 1));
      }
      assert.equal(actualHash.digest("hex"), expectedHash.digest("hex"));
      assert.ok(peak <= 65536);
      await assert.rejects(c.read(), code("closed"));
      assert.equal(c.tcp().stats().deliveredBytes, bytes.length);
      assert.equal(c.stats().messages, 4096);
      assert.equal(c.stats().workspaceBytes, 0);
    } finally {
      assert.equal((await c.close()).forced, false);
      await destroy(s);
    }
  },
);
test("abort a partial envelope,then reopen the same fixed port with a fresh common cursor", async () => {
  const initial = await createMoticonEndpointNode(options),
    localPort = initial.tcp().address().port;
  await initial.close();
  for (let i = 0; i < 12; i++) {
    const ac = new AbortController(),
      definition = moticonEndpointDeviceNode(
        { activity: true },
        {
          ...options,
          signal: ac.signal,
          source: { ...options.source, connectionId: "reopen-" + i },
          tcp: { ...options.tcp, localPort },
        },
      );
    const d = createHealthApi({ insole: definition }).device("insole");
    let s;
    try {
      await d.start({});
      s = await phone(localPort);
      s.write(Uint8Array.of(0, 4, 9));
      const reading = d.getActivity();
      await until(() => d.api.connection().stats().pendingBytes === 3);
      ac.abort();
      assert.notEqual((await reading).status, "ok");
      await d.disconnect();
      assert.equal(d.api.lastCloseResult.forced, false);
      assert.equal(d.api.lastCloseResult.partialBytes, 3);
    } finally {
      await d.disconnect();
      await destroy(s);
    }
  }
});
