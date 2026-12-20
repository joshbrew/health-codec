import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer, createConnection } from "node:net";
import { once } from "node:events";
import { acceptTcpPort } from "../src/ports.mjs";
import {
  connectSysmexCs2500,
  sysmexCs2500Results,
  sysmexCs2500PlateletResults,
} from "health-codec/clinical/sysmex-cs2500";
import { connectHealthServer } from "health-codec/api/remote";
import { startHealthDemoWorker } from "../src/server.mjs";
import {
  cs2500Frames,
  cs2500Application,
  cs2500Source,
} from "../../health-codec/tests/fixtures/cs2500-feed.mjs";
import {
  ousProfile,
  ousFrames,
  ousApplication,
} from "../../health-codec/tests/fixtures/cs2500-ous.mjs";
const delay = (ms) => new Promise((r) => setTimeout(r, ms));
async function connectIpu(port) {
  for (let i = 0; i < 100; i++) {
    const s = createConnection({ host: "127.0.0.1", port });
    s.on("error", () => {});
    try {
      await once(s, "connect");
      return s;
    } catch (e) {
      s.destroy();
      if (i === 99) throw e;
      await delay(10);
    }
  }
}
function sendIpu(socket, frames = cs2500Frames) {
  const replies = [];
  let index = -1;
  socket.on("data", (b) => {
    for (const ack of b) {
      replies.push(ack);
      if (ack !== 6) {
        socket.destroy(Error("Unexpected test ACK"));
        return;
      }
      if (++index < frames.length) {
        const f = frames[index];
        socket.write(f.subarray(0, 3));
        socket.write(f.subarray(3));
      } else socket.write(Uint8Array.of(4));
    }
  });
  socket.write(Uint8Array.of(5));
  return replies;
}
test("IPU as actual TCP client feeds a host-server receiver with typed native/raw reports", async (t) => {
  const server = createServer({ pauseOnConnect: true });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise((r) => server.close(r)));
  const opening = connectSysmexCs2500({
    source: { ...cs2500Source, transport: "tcp" },
    mode: "receiver",
    openPort: (signal) =>
      acceptTcpPort(server, {
        peerAddress: "127.0.0.1",
        signal,
        readTimeoutMs: null,
      }),
    acceptFrame: () => true,
  });
  const peer = await connectIpu(server.address().port);
  t.after(() => peer.destroy());
  const c = await opening;
  t.after(() => c.close());
  const replies = sendIpu(peer),
    b = await c.read();
  assert.equal(b.rawMessage, b.message.original);
  assert.deepEqual(b.rawMessage.raw, cs2500Application);
  assert.equal(sysmexCs2500Results(b.message)[0].sampleKind, "quality-control");
  assert.equal(c.api.port().api.socket().remoteAddress, "127.0.0.1");
  assert.equal(replies.length, 7);
  await delay(10);
  assert.equal(replies.length, 8);
  assert.equal((await c.close()).forced, false);
});
test(
  "CS-2500 IPU client → owned receiver in worker → authenticated HTTP common handle",
  { timeout: 15000 },
  async (t) => {
    const reserve = createServer();
    reserve.listen(0, "127.0.0.1");
    await once(reserve, "listening");
    const port = reserve.address().port;
    await new Promise((r) => reserve.close(r));
    const moduleUrl = new URL(
      "./sysmex-cs2500-server-fixture.mjs",
      import.meta.url,
    );
    moduleUrl.searchParams.set("port", String(port));
    const host = await startHealthDemoWorker({
      moduleUrl,
      ownerId: "fixture-owner",
      deviceIds: ["lab"],
      allowedOrigins: [],
      sockets: false,
    });
    t.after(() => host.close());
    const client = await connectHealthServer(host.url, { token: host.token });
    t.after(() => client.close());
    const opening = client.start("lab");
    const peer = await connectIpu(port);
    t.after(() => peer.destroy());
    const replies = sendIpu(peer),
      lab = await opening,
      r = await lab.getEvents();
    assert.equal(r.status, "ok");
    assert.equal(r.raw.source.targetUserId, "fixture-owner");
    assert.equal(r.raw.source.deviceId, "configured-cs2500");
    assert.deepEqual(r.raw.rawMessage.raw, cs2500Application);
    assert.equal(
      sysmexCs2500Results(r.data.events)[0].native.value.raw,
      "----.-",
    );
    assert.equal(r.data.events.records[4].kind, "calibration-comment");
    assert.equal(r.data.events.records[5].kind, "reagent-lot-comment");
    await delay(10);
    assert.equal(replies.length, 8);
    await client.close();
    assert.equal((await host.close()).forced, false);
  },
);
test(
  "OUS platelet report keeps code-less levels and image references through the worker HTTP route",
  { timeout: 15000 },
  async (t) => {
    const reserve = createServer();
    reserve.listen(0, "127.0.0.1");
    await once(reserve, "listening");
    const port = reserve.address().port;
    await new Promise((r) => reserve.close(r));
    const moduleUrl = new URL(
      "./sysmex-cs2500-server-fixture.mjs",
      import.meta.url,
    );
    moduleUrl.searchParams.set("port", String(port));
    moduleUrl.searchParams.set("profile", ousProfile);
    const host = await startHealthDemoWorker({
      moduleUrl,
      ownerId: "fixture-owner",
      deviceIds: ["lab"],
      allowedOrigins: [],
      sockets: false,
    });
    t.after(() => host.close());
    const client = await connectHealthServer(host.url, { token: host.token });
    t.after(() => client.close());
    const starting = client.start("lab"),
      p = await connectIpu(port);
    t.after(() => p.destroy());
    const replies = sendIpu(p, ousFrames),
      lab = await starting,
      r = await lab.getEvents();
    assert.equal(r.status, "ok");
    assert.equal(r.data.events.profile, ousProfile);
    assert.deepEqual(r.raw.rawMessage.raw, ousApplication);
    assert.equal(sysmexCs2500PlateletResults(r.data.events).length, 14);
    const level = sysmexCs2500PlateletResults(r.data.events).find(
      (v) => v.parameter === "~APAL",
    );
    assert.equal(level.result.test.code, "");
    assert.equal(level.result.native.completedTime.raw, "20261101020202");
    await delay(10);
    assert.equal(replies.length, 19);
    await client.close();
    assert.equal((await host.close()).forced, false);
  },
);
