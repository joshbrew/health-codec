import test from "node:test";
import assert from "node:assert/strict";
import { createHealthApi } from "health-codec/api";
import {
  createNeuroelectricsTcp,
  neuroelectricsTcpDevice,
} from "health-codec-node/neuroelectrics/tcp";
import {
  startNicFixture,
  frame,
  layout,
  source,
} from "./neuroelectrics-tcp-fixture.mjs";
test("actual NIC-format socket preserves fragmented signed words and grants only local marker writes", async () => {
  const f = await startNicFixture((s) => {
    s.write(frame().subarray(0, 3));
    setTimeout(() => s.write(frame().subarray(3)), 5);
  });
  let c;
  try {
    c = await createNeuroelectricsTcp(layout, {
      host: f.host,
      port: f.port,
      source,
      markerWrites: true,
    });
    const r = await c.read();
    assert.equal(r.packet.channels[0].values[0], 16777217);
    assert.equal(r.packet.markers[0], -2);
    assert.deepEqual(r.packet.bytes, new Uint8Array(frame()));
    const receipt = await c.writeMarker(-17);
    assert.equal(receipt.nicAcknowledged, false);
    await new Promise((resolve) => setTimeout(resolve, 10));
    assert.equal(
      Buffer.concat(f.received).toString(),
      "<TRIGGER>-17</TRIGGER>",
    );
  } finally {
    await c?.close();
    await f.close();
  }
});
test("inert common definition pins host identity and reads one continuous native cursor", async () => {
  const f = await startNicFixture((s) =>
    s.write(Buffer.concat([frame(100, 1), frame(200, 2)])),
  );
  try {
    const options = {
      host: f.host,
      port: f.port,
      source: { ...source },
      batchSamples: 1,
    };
    const definition = neuroelectricsTcpDevice(layout, options);
    options.source.targetUserId = "changed";
    assert.equal(f.sockets.size, 0);
    const d = createHealthApi({ board: definition }).device("board");
    await d.start({});
    const r = await d.getEeg();
    assert.equal(r.raw.source.targetUserId, "fixture-owner");
    assert.equal(r.data.eeg.firstSample, 0);
    const e = await d.getEvents();
    assert.equal(e.data.events[0].clock.index, 1);
    assert.equal(e.data.events[0].code.value, 2);
    assert.equal("writeMarker" in d.api.connection(), false);
    await d.disconnect();
  } finally {
    await f.close();
  }
});
test("a disconnected partial frame fails visibly with unconsumed byte evidence", async () => {
  const f = await startNicFixture((s) => {
    s.write(new Uint8Array([1, 2, 3]));
    setTimeout(() => s.destroy(), 20);
  });
  let c;
  try {
    c = await createNeuroelectricsTcp(layout, {
      host: f.host,
      port: f.port,
      source,
    });
    await assert.rejects(c.read());
    const close = await c.close();
    assert.equal(close.partialBytes, 3);
    assert.equal(close.nativeAcquisitionStopped, false);
    assert.equal(c.stats().workspaceBytes, 0);
  } finally {
    await c?.close();
    await f.close();
  }
});
test("read deadline closes an idle socket without reconnect or remote acquisition command", async () => {
  const f = await startNicFixture(() => {});
  let c;
  try {
    c = await createNeuroelectricsTcp(layout, {
      host: f.host,
      port: f.port,
      source,
      timeoutMs: 30,
    });
    await assert.rejects(c.read(), (e) => e.code === "deadline");
    assert.equal(c.closed, true);
    assert.equal(f.received.length, 0);
    assert.equal((await c.close()).forced, false);
  } finally {
    await c?.close();
    await f.close();
  }
});
test("remote setup and endpoint guesses are rejected before opening a socket", async () => {
  for (const options of [
    { host: "localhost", port: 1234, source },
    { host: "127.0.0.1", port: 0, source },
    { host: "127.0.0.1", port: 1234, source, stimulation: true },
  ])
    assert.throws(() => neuroelectricsTcpDevice(layout, options));
  const f = await startNicFixture();
  try {
    const d = createHealthApi({
      board: neuroelectricsTcpDevice(layout, {
        host: f.host,
        port: f.port,
        source,
      }),
    }).device("board");
    await assert.rejects(d.start({ host: "arbitrary" }));
    assert.equal(f.sockets.size, 0);
  } finally {
    await f.close();
  }
});
