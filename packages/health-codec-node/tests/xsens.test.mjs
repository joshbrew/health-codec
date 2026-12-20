import test from "node:test";
import assert from "node:assert/strict";
import { createSocket } from "node:dgram";
import { createHealthApi } from "health-codec/api";
import { MvnError } from "health-codec/local/xsens";
import { mvnUdpDevice } from "../src/xsens.mjs";
import { source, packet, bind, send, close } from "./xsens-source.mjs";
import { verifyMvn } from "./xsens-proof.mjs";
const code = (c) => (e) => e instanceof MvnError && e.code === c;
const wait = () => new Promise((r) => setTimeout(r, 15));
async function fixture(t, udp = {}) {
  const sender = createSocket("udp4"),
    remotePort = await bind(sender),
    def = mvnUdpDevice({
      profile: "mvn2019-cpp68",
      characterId: 7,
      source,
      timeoutMs: 500,
      udp: {
        localAddress: "127.0.0.1",
        localPort: 0,
        remote: { address: "127.0.0.1", port: remotePort },
        ...udp,
      },
    }),
    board = createHealthApi({ board: def }).device("board");
  t.after(() => board.disconnect());
  t.after(() => close(sender));
  await board.start({});
  return { sender, def, board, port: def.api.udp().address().port };
}
test("real UDP carries typed pose/native clocks and no-backend common motion data", async (t) => {
  const f = await fixture(t);
  await send(f.sender, f.port, packet("02"));
  const a = await f.board.getActivity();
  assert.equal(a.status, "ok");
  assert.equal(a.data.activity.kind, "quaternion");
  assert.equal(a.raw.packet.header.sampleCounter, 0xffffffff);
  await send(f.sender, f.port, packet("23"));
  const m = await f.board.getMagnetometer();
  assert.equal(m.status, "ok");
  assert.equal(m.data.magnetometer.readings[0].frame, "sensor-local");
  assert.equal(f.def.api.udp().stats().delivered, 2);
});
test("source port filtering rejects unrelated datagrams before parsing", async (t) => {
  const f = await fixture(t),
    other = createSocket("udp4");
  await bind(other);
  t.after(() => close(other));
  await send(other, f.port, new Uint8Array([1, 2, 3]));
  await send(f.sender, f.port, packet("02"));
  assert.equal((await f.board.getActivity()).status, "ok");
  assert.equal(f.def.api.udp().stats().rejectedPeers, 1);
});
test("shared fixed-capacity UDP ring wraps without stale slots or changing packet order", async (t) => {
  const f = await fixture(t, { maxBufferedDatagrams: 3 });
  const receiver = f.def.api.udp();
  for (let cycle = 0; cycle < 6; cycle++) {
    for (let i = 0; i < 3; i++) {
      const b = packet("02");
      new DataView(b.buffer).setUint32(6, cycle * 3 + i);
      await send(f.sender, f.port, b);
    }
    await wait();
    assert.equal(receiver.stats().bufferedDatagrams, 3);
    for (let i = 0; i < 3; i++) {
      const r = await f.board.getActivity();
      assert.equal(r.raw.packet.header.sampleCounter, cycle * 3 + i);
    }
    assert.equal(receiver.stats().bufferedBytes, 0);
  }
  assert.equal(receiver.stats().received, 18);
});
test("overflow closes visibly and purges retained datagrams while consumer is idle", async (t) => {
  const f = await fixture(t, { maxBufferedDatagrams: 1 });
  await send(f.sender, f.port, packet("02"));
  await send(f.sender, f.port, packet("02"));
  await wait();
  const r = await f.board.getActivity();
  assert.equal(r.status, "source-error");
  assert.equal(r.code, "capacity");
  assert.equal(f.def.api.udp().closed, true);
  assert.equal(f.def.api.udp().stats().bufferedDatagrams, 0);
});
test("pending raw UDP reads are exclusive and close clears outstanding waits", async (t) => {
  const f = await fixture(t),
    receiver = f.def.api.udp(),
    reading = receiver.read();
  await assert.rejects(receiver.read(), code("busy"));
  const closing = receiver.close();
  await assert.rejects(reading, code("closed"));
  assert.deepEqual(await closing, { forced: false });
});
test("invalid UDP endpoint fails before binding and cannot alter host selection", async (t) => {
  const def = mvnUdpDevice({
    profile: "mvn2019-cpp68",
    characterId: 7,
    source,
    udp: {
      localAddress: "localhost",
      localPort: 0,
      remote: { address: "127.0.0.1" },
    },
  });
  const board = createHealthApi({ board: def }).device("board");
  t.after(() => board.disconnect());
  await assert.rejects(board.start({}));
  assert.equal(board.state(), "setup-required");
});
test("actual passive UDP acquisition runs inside the existing authenticated worker/server", async () => {
  const e = await verifyMvn();
  assert.equal(e.workerHttp, true);
  assert.equal(e.actualUdp, true);
  assert.equal(e.optionalBackends, 0);
});
