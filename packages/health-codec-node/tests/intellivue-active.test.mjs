import test from "node:test";
import assert from "node:assert/strict";
import { createSocket } from "node:dgram";
import { setTimeout as delay } from "node:timers/promises";
import { createHealthApi } from "health-codec/api";
import { IntellivueError } from "health-codec/clinical/intellivue";
import { intellivueUdpDevice } from "health-codec-node/intellivue";
import {
  openSelectedUdpDuplex,
  openSelectedUdpReceiver,
} from "../src/transports/network/udp.mjs";
import { startSyntheticIntellivue } from "./intellivue-peer.mjs";
import { source } from "./intellivue-active-fixture.mjs";
import { offer } from "./intellivue-control.mjs";
const options = (port) => ({
  mode: "active-read-only",
  source,
  association: offer,
  resultClock: { kind: "client-monotonic" },
  polls: [{ kind: "single", objectType: "numerics", attributeGroup: 0x0803 }],
  udp: {
    localAddress: "127.0.0.1",
    localPort: 0,
    remote: { address: "127.0.0.1", port },
    closeTimeoutMs: 100,
    timeoutMs: 1000,
  },
});
test("actual selected UDP starts and reads on one source port,confirms MDS/releases,and reopens", async () => {
  const peer = await startSyntheticIntellivue(),
    config = options(peer.port),
    definition = intellivueUdpDevice(
      { heartRate: { kind: "numeric", physioIds: [0x4182] }, profile: true },
      config,
    ),
    d = createHealthApi({ monitor: definition }).device("monitor");
  config.udp.remote.port = 1;
  config.source.targetUserId = "changed";
  try {
    await d.start({});
    const address = d.api.udp().address;
    assert.ok(address.port > 0);
    assert.equal((await d.getProfile()).data.profile.mode, "active-read-only");
    const r = await d.getHeartRate();
    assert.equal(r.status, "ok");
    assert.equal(r.raw.source.targetUserId, "owner");
    assert.equal(r.data.heartRate.records[0].value.value.value, 32);
    assert.ok(r.raw.receivedTimeMs > Date.now() - 10000);
    assert.equal(r.raw.peer.port, peer.port);
    await d.disconnect();
    assert.equal(d.api.lastCloseResult.associationReleased, true);
    assert.equal(d.api.lastCloseResult.portClosed, true);
    assert.equal(new Set(peer.records.map((r) => r.peer.port)).size, 1);
    assert.equal(peer.stats().errors, 0);
    await d.start({});
    assert.equal((await d.getHeartRate()).status, "ok");
    await d.disconnect();
    assert.equal(peer.stats().releases, 2);
    assert.equal(peer.stats().associationSourcePorts.length, 2);
  } finally {
    await d.disconnect();
    await peer.close();
    source.targetUserId = "owner";
  }
});
test("host-pinned startup rejects arbitrary configuration before binding", async () => {
  const peer = await startSyntheticIntellivue(),
    d = createHealthApi({
      monitor: intellivueUdpDevice({ activity: true }, options(peer.port)),
    }).device("monitor");
  try {
    assert.equal(
      (await d.setup({ peer: { address: "127.0.0.1", port: 1 } })).status,
      "source-error",
    );
    assert.equal(peer.records.length, 0);
  } finally {
    await d.disconnect();
    await peer.close();
  }
});
test("duplex UDP allows simultaneous read/write,snapshots bytes and rejects wrong peers", async () => {
  const server = createSocket("udp4"),
    stranger = createSocket("udp4");
  await new Promise((resolve) => server.bind(0, "127.0.0.1", resolve));
  await new Promise((resolve) => stranger.bind(0, "127.0.0.1", resolve));
  const p = openSelectedUdpDuplex(
    {
      localAddress: "127.0.0.1",
      localPort: 0,
      remote: { address: "127.0.0.1", port: server.address().port },
      readTimeoutMs: null,
    },
    IntellivueError,
  );
  server.on("message", (bytes, r) => server.send(bytes, r.port, r.address));
  try {
    await p.ready;
    const waiting = p.read(),
      bytes = Uint8Array.of(1, 2, 3),
      sent = p.write(bytes);
    bytes.fill(0);
    await sent;
    assert.deepEqual((await waiting).bytes, Uint8Array.of(1, 2, 3));
    await new Promise((resolve, reject) =>
      stranger.send(Uint8Array.of(9), p.address().port, "127.0.0.1", (e) =>
        e ? reject(e) : resolve(),
      ),
    );
    await delay(10);
    assert.equal(p.stats().rejectedPeers, 1);
  } finally {
    await p.close();
    await new Promise((resolve) => server.close(resolve));
    await new Promise((resolve) => stranger.close(resolve));
  }
});
test("UDP queue overflow closes visibly without evicting a datagram and receivers stay read-only", async () => {
  const sender = createSocket("udp4");
  await new Promise((resolve) => sender.bind(0, "127.0.0.1", resolve));
  const opts = {
    localAddress: "127.0.0.1",
    localPort: 0,
    remote: { address: "127.0.0.1", port: sender.address().port },
    maxBufferedDatagrams: 1,
    readTimeoutMs: null,
  };
  const r = openSelectedUdpReceiver(opts, IntellivueError),
    p = openSelectedUdpDuplex(opts, IntellivueError);
  try {
    await Promise.all([p.ready, r.ready]);
    assert.equal(r.write, undefined);
    const port = p.address().port;
    for (let i = 0; i < 2; i++)
      await new Promise((resolve) =>
        sender.send(Uint8Array.of(i), port, "127.0.0.1", resolve),
      );
    await delay(20);
    assert.equal(p.closed, true);
    await assert.rejects(p.read(), (e) => e.code === "capacity");
    assert.equal((await p.close()).forced, false);
  } finally {
    await r.close();
    await p.close();
    await new Promise((resolve) => sender.close(resolve));
  }
});
test("selected IPv6 loopback uses the same duplex ownership and native boundaries", async (t) => {
  const server = createSocket("udp6");
  try {
    await new Promise((resolve, reject) => {
      server.once("error", reject);
      server.bind(0, "::1", resolve);
    });
  } catch {
    try {
      server.close();
    } catch {}
    t.skip("IPv6 loopback unavailable");
    return;
  }
  const p = openSelectedUdpDuplex(
    {
      localAddress: "::1",
      localPort: 0,
      remote: { address: "::1", port: server.address().port },
      readTimeoutMs: null,
    },
    IntellivueError,
  );
  server.on("message", (bytes, r) => server.send(bytes, r.port, r.address));
  try {
    await p.ready;
    const read = p.read();
    await p.write(Uint8Array.of(4, 5));
    assert.deepEqual((await read).bytes, Uint8Array.of(4, 5));
  } finally {
    await p.close();
    await new Promise((resolve) => server.close(resolve));
  }
});
