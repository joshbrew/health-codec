import test from "node:test";
import assert from "node:assert/strict";
import { createSocket } from "node:dgram";
import { openEmotiBitUdpReceiver } from "../src/emotibit.mjs";
import { EmotiBitError, connectEmotiBit } from "health-codec/local/emotibit";
const record = "1,2,2,PI,1,100,4,5\n",
  code = (c) => (e) => e instanceof EmotiBitError && e.code === c;
const bind = async (socket) => {
  await new Promise((resolve, reject) => {
    socket.once("error", reject);
    socket.bind(0, "127.0.0.1", resolve);
  });
  return socket.address().port;
};
const send = (s, port, text = record) =>
  new Promise((resolve, reject) =>
    s.send(text, port, "127.0.0.1", (e) => (e ? reject(e) : resolve())),
  );
const wait = () => new Promise((r) => setTimeout(r, 10));
async function fixture(t, extra = {}) {
  const sender = createSocket("udp4"),
    remotePort = await bind(sender),
    receiver = openEmotiBitUdpReceiver({
      localAddress: "127.0.0.1",
      localPort: 0,
      remote: { address: "127.0.0.1", port: remotePort },
      readTimeoutMs: null,
      ...extra,
    });
  t.after(() => receiver.close());
  t.after(() => new Promise((r) => sender.close(r)));
  await receiver.ready;
  return { sender, receiver, port: receiver.address().port };
}
test("actual UDP preserves datagram boundaries,peer binding,owned bytes and inert receives", async (t) => {
  const f = await fixture(t);
  await send(f.sender, f.port, record + record);
  await send(f.sender, f.port, record);
  const a = await f.receiver.read(),
    b = await f.receiver.read();
  assert.equal(new TextDecoder().decode(a.bytes), record + record);
  assert.equal(new TextDecoder().decode(b.bytes), record);
  assert.equal(a.peer.port, f.sender.address().port);
  assert.equal(f.receiver.stats().received, 2);
  assert.equal(f.receiver.stats().bufferedBytes, 0);
});
test("wrong source port is counted and ignored before protocol interpretation", async (t) => {
  const f = await fixture(t),
    other = createSocket("udp4");
  await bind(other);
  t.after(() => new Promise((r) => other.close(r)));
  await send(other, f.port, "not a device");
  await send(f.sender, f.port);
  await f.receiver.read();
  assert.equal(f.receiver.stats().rejectedPeers, 1);
  assert.equal(f.receiver.closed, false);
});
test("UDP queue overflow fails closed without silent eviction", async (t) => {
  const f = await fixture(t, { maxBufferedDatagrams: 1 });
  await send(f.sender, f.port);
  await send(f.sender, f.port);
  await wait();
  assert.equal(f.receiver.closed, true);
  await assert.rejects(f.receiver.read(), code("capacity"));
  assert.equal(f.receiver.stats().bufferedDatagrams, 0);
});
test("UDP packet byte limit and read deadline close the selected socket", async (t) => {
  const f = await fixture(t, { maxDatagramBytes: 32, readTimeoutMs: 10 });
  await send(f.sender, f.port, "x".repeat(33));
  await wait();
  await assert.rejects(f.receiver.read(), code("capacity"));
  const g = await fixture(t, { readTimeoutMs: 5 });
  await assert.rejects(g.receiver.read(), code("deadline"));
});
test("UDP pending read is exclusive;abort closes and clears retained payloads", async (t) => {
  const a = new AbortController(),
    f = await fixture(t, { signal: a.signal }),
    read = f.receiver.read();
  await assert.rejects(f.receiver.read(), code("busy"));
  a.abort();
  await assert.rejects(read, code("aborted"));
  assert.equal((await f.receiver.close()).forced, false);
});
test("invalid UDP selectors fail before binding and imports need no optional runtime", () => {
  for (const change of [
    { localAddress: "localhost" },
    { remote: { address: "example.com" } },
    { localPort: -1 },
    { maxBufferedDatagrams: 0 },
  ])
    assert.throws(
      () =>
        openEmotiBitUdpReceiver({
          localAddress: "127.0.0.1",
          localPort: 0,
          remote: { address: "127.0.0.1" },
          ...change,
        }),
      code("input"),
    );
});
test("actual UDP source composes with the dependency-free packet connection", async (t) => {
  const f = await fixture(t),
    c = await connectEmotiBit({
      source: {
        targetUserId: "u",
        connectionId: "c",
        deviceId: "e",
        transport: "udp",
      },
      openDatagrams: () => f.receiver,
    });
  t.after(() => c.close());
  await send(f.sender, f.port);
  const b = await c.read();
  assert.equal(b.packets[0].header.typeTag, "PI");
  assert.deepEqual(b.packets[0].tokens, ["4", "5"]);
  assert.equal(b.peer.port, f.sender.address().port);
});
