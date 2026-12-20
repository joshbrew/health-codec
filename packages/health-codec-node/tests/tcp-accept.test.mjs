import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer, createConnection } from "node:net";
import { once } from "node:events";
import { adoptTcpPort, acceptTcpPort } from "health-codec-node/ports";
const tick = () => new Promise((r) => setTimeout(r, 0));
async function listener(t) {
  const server = createServer({ pauseOnConnect: true });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const sockets = [];
  t.after(async () => {
    for (const s of sockets) s.destroy();
    await new Promise((r) => server.close(r));
  });
  return {
    server,
    async peer() {
      const s = createConnection({
        host: "127.0.0.1",
        port: server.address().port,
      });
      s.on("error", () => {});
      sockets.push(s);
      await once(s, "connect");
      return s;
    },
  };
}
const opts = {
  peerAddress: "127.0.0.1",
  timeoutMs: 1000,
  closeTimeoutMs: 100,
  readTimeoutMs: null,
};
test("real accepted plain TCP socket keeps exact native API and bounded binary reads/writes", async (t) => {
  const h = await listener(t),
    pending = acceptTcpPort(h.server, { ...opts, maxPacketBytes: 3 }),
    peer = await h.peer(),
    p = await pending;
  assert.equal(h.server.listening, true);
  assert.equal(p.api.socket().remoteAddress, "127.0.0.1");
  await p.ready;
  peer.write(Uint8Array.of(0, 1, 2, 3, 4));
  const a = await p.read(),
    b = await p.read();
  assert.deepEqual([...a.bytes, ...b.bytes], [0, 1, 2, 3, 4]);
  assert.equal(a.transport, "tcp");
  const received = once(peer, "data");
  await p.write(Uint8Array.of(6));
  assert.deepEqual([...(await received)[0]], [6]);
  assert.deepEqual(await p.close(), { forced: false });
  assert.equal(p.api.socket().destroyed, true);
});
test("adoption rejects a second owner and validation failure leaves native socket with its caller", async (t) => {
  const h = await listener(t),
    native = once(h.server, "connection"),
    peer = await h.peer(),
    [socket] = await native;
  assert.throws(
    () => adoptTcpPort(socket, { maxPacketBytes: 0 }),
    (e) => e.code === "input",
  );
  assert.equal(socket.destroyed, false);
  const p = adoptTcpPort(socket, opts);
  assert.equal(p.api.socket(), socket);
  assert.throws(
    () => adoptTcpPort(socket, opts),
    (e) => e.code === "ownership",
  );
  await p.close();
  assert.throws(
    () => adoptTcpPort(socket, opts),
    (e) => e.code === "ownership",
  );
  peer.destroy();
});
test("flowing,text and independently consumed sockets cannot be adopted", async (t) => {
  const h = await listener(t);
  for (const mode of ["flowing", "text", "reader"]) {
    const native = once(h.server, "connection"),
      peer = await h.peer(),
      [socket] = await native;
    if (mode === "flowing") socket.resume();
    if (mode === "text") socket.setEncoding("utf8");
    if (mode === "reader") socket.on("readable", () => {});
    assert.throws(
      () => adoptTcpPort(socket, opts),
      (e) => e.code === "ownership",
    );
    assert.equal(socket.destroyed, false);
    socket.destroy();
    peer.destroy();
  }
});
test("one server waiter,abort removal and fresh subsequent acceptance retain listener ownership", async (t) => {
  const h = await listener(t),
    life = new AbortController(),
    pending = acceptTcpPort(h.server, { ...opts, signal: life.signal });
  assert.throws(
    () => acceptTcpPort(h.server, opts),
    (e) => e.code === "ownership",
  );
  life.abort();
  await assert.rejects(pending, (e) => e.code === "aborted");
  assert.equal(h.server.listenerCount("connection"), 0);
  assert.equal(h.server.listening, true);
  const again = acceptTcpPort(h.server, opts);
  await h.peer();
  const p = await again;
  await p.close();
});
test("acceptance timeout and server close settle without closing a caller-owned listener implicitly", async (t) => {
  const h = await listener(t);
  await assert.rejects(
    acceptTcpPort(h.server, { ...opts, timeoutMs: 10 }),
    (e) => e.code === "deadline",
  );
  assert.equal(h.server.listening, true);
  assert.equal(h.server.listenerCount("connection"), 0);
  const pending = acceptTcpPort(h.server, opts);
  h.server.close();
  await assert.rejects(pending, (e) => e.code === "closed");
});
test("peer address filter is explicit and bounded,rejected peers cannot become a port", async (t) => {
  const h = await listener(t),
    pending = acceptTcpPort(h.server, {
      ...opts,
      peerAddress: "127.0.0.2",
      maxRejectedConnections: 1,
    });
  const rejected = assert.rejects(pending, (e) => e.code === "ownership");
  await h.peer();
  await rejected;
  assert.equal(h.server.listening, true);
  assert.equal(h.server.listenerCount("connection"), 0);
});
test("accepted port lifetime abort stops an idle reader and returns immutable native close evidence", async (t) => {
  const h = await listener(t),
    life = new AbortController(),
    pending = acceptTcpPort(h.server, { ...opts, signal: life.signal });
  await h.peer();
  const p = await pending,
    read = p.read();
  life.abort();
  await assert.rejects(read, (e) => e.code === "aborted");
  const r = await p.close();
  assert.equal(r.forced, false);
  assert.equal(Object.isFrozen(r), true);
  assert.equal(h.server.listening, true);
});
test("invalid peer,pre-abort,competing listener or limits reject before installing an accept waiter", async (t) => {
  const h = await listener(t);
  for (const extra of [
    { peerAddress: "localhost" },
    { peerAddress: "" },
    { maxRejectedConnections: 0 },
    { maxPacketBytes: 0 },
    { signal: AbortSignal.abort() },
  ])
    assert.throws(
      () => acceptTcpPort(h.server, { ...opts, ...extra }),
      (e) => ["input", "aborted"].includes(e.code),
    );
  assert.equal(h.server.listenerCount("connection"), 0);
  const other = () => {};
  h.server.on("connection", other);
  assert.throws(
    () => acceptTcpPort(h.server, opts),
    (e) => e.code === "ownership",
  );
  h.server.off("connection", other);
  await tick();
});
