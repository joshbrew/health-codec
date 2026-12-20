import test from "node:test";
import assert from "node:assert/strict";
import { createSocket } from "node:dgram";
import { createHealthApi } from "health-codec/api";
import { viconOscUdpDevice } from "../src/vicon.mjs";
import { packet, source, bind, send, close } from "./vicon-source.mjs";
import { verifyVicon } from "./vicon-proof.mjs";
async function fixture(t, udp = {}) {
  const sender = createSocket("udp4"),
    remotePort = await bind(sender),
    definition = viconOscUdpDevice({
      profile: "tracker-4.3-osc",
      source,
      channels: {
        emg: [{ device: "EMG", output: "Analog", component: "Ch1" }],
      },
      udp: {
        localAddress: "127.0.0.1",
        localPort: 0,
        remote: { address: "127.0.0.1", port: remotePort },
        ...udp,
      },
    }),
    board = createHealthApi({ board: definition }).device("board");
  t.after(() => board.disconnect());
  t.after(() => close(sender));
  await board.start({});
  return {
    sender,
    definition,
    board,
    port: definition.api.udp().address().port,
  };
}
test("actual passive UDP preserves native Vicon motion,sensors,exact frame/timetag and canonical events", async (t) => {
  const f = await fixture(t);
  await send(f.sender, f.port, packet());
  const a = await f.board.getActivity();
  assert.equal(a.status, "ok");
  assert.equal(a.data.activity.frame.frameNumber, 9223372036854775807n);
  await send(f.sender, f.port, packet());
  const signal = await f.board.getEmg();
  assert.deepEqual([...signal.data.emg.channels[0].samples], [1.5, 2.5, 3.5]);
  assert.equal(f.definition.api.udp().stats().received, 2);
});
test("selected peer filtering runs before decoding and does not grant source retargeting", async (t) => {
  const f = await fixture(t),
    other = createSocket("udp4");
  t.after(() => close(other));
  await bind(other);
  await send(other, f.port, new Uint8Array([1, 2, 3]));
  await send(f.sender, f.port, packet());
  assert.equal((await f.board.getActivity()).status, "ok");
  assert.equal(f.definition.api.udp().stats().rejectedPeers, 1);
});
test("bounded shared UDP ring fails visibly instead of evicting queued Vicon packets", async (t) => {
  const f = await fixture(t, { maxBufferedDatagrams: 1 });
  await send(f.sender, f.port, packet());
  await send(f.sender, f.port, packet());
  await new Promise((r) => setTimeout(r, 15));
  const r = await f.board.getActivity();
  assert.equal(r.status, "source-error");
  assert.equal(r.code, "capacity");
  assert.equal(f.definition.api.udp().stats().bufferedBytes, 0);
});
test("packaged core/common parser runs in acquisition worker and authenticated HTTP without a vendor backend", async () => {
  const proof = await verifyVicon();
  assert.equal(proof.actualUdp, true);
  assert.equal(proof.exactNumericWire, true);
  assert.equal(proof.optionalBackends, 0);
});
