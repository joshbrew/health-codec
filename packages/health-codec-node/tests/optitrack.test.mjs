import test from "node:test";
import assert from "node:assert/strict";
import { createSocket } from "node:dgram";
import { createHealthApi } from "health-codec/api";
import { natNetUdpDevice } from "../src/optitrack.mjs";
import { openSelectedUdpReceiver } from "../src/transports/network/udp.mjs";
import { NatNetError } from "health-codec/local/optitrack";
import { packet, source, bind, send, close } from "./optitrack-source.mjs";
import { verifyOptiTrack } from "./optitrack-proof.mjs";
async function fixture(t, udp = {}, afterRegistration = () => {}) {
  const sender = createSocket("udp4"),
    remotePort = await bind(sender),
    definition = natNetUdpDevice({
      profile: "natnet-4.2",
      source,
      channels: { emg: [{ kind: "device", id: 3, channel: 0 }] },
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
  afterRegistration();
  await board.start({});
  return {
    sender,
    definition,
    board,
    port: definition.api.udp().address().port,
  };
}
test("actual passive UDP carries typed NatNet frame/analog fields and original exact clocks", async (t) => {
  const f = await fixture(t);
  await send(f.sender, f.port, packet("full-frame"));
  const a = await f.board.getActivity();
  assert.equal(a.status, "ok");
  assert.equal(a.data.activity.cameraMidExposureTicks, 0xffffffffffffffffn);
  assert.equal(a.data.activity.skeletons[0].id, 8);
  await send(f.sender, f.port, packet("full-frame"));
  const e = await f.board.getEmg();
  assert.deepEqual([...e.data.emg.channels[0].samples], [1.5, 2.5, 3.5]);
});
test("selected sender filtering precedes protocol parsing", async (t) => {
  const f = await fixture(t),
    other = createSocket("udp4");
  await bind(other);
  t.after(() => close(other));
  await send(other, f.port, new Uint8Array([1, 2, 3]));
  await send(f.sender, f.port, packet("full-frame"));
  assert.equal((await f.board.getActivity()).status, "ok");
  assert.equal(f.definition.api.udp().stats().rejectedPeers, 1);
});
test("explicit snapshotted IPv4 multicast membership receives on loopback and closes cleanly", async (t) => {
  const group = "239.255.42.98",
    membership = { group, interfaceAddress: "127.0.0.1" },
    f = await fixture(
      t,
      { localAddress: "0.0.0.0", multicast: membership },
      () => {
        membership.group = "127.0.0.1";
        membership.interfaceAddress = "hostname";
      },
    );
  f.sender.setMulticastInterface("127.0.0.1");
  f.sender.setMulticastLoopback(true);
  f.sender.setMulticastTTL(1);
  const reading = f.board.getActivity();
  await new Promise((resolve, reject) =>
    f.sender.send(packet("full-frame"), f.port, group, (e) =>
      e ? reject(e) : resolve(),
    ),
  );
  const r = await reading;
  assert.equal(r.status, "ok");
  assert.equal(r.raw.packet.data.frameNumber, -2147483648);
  assert.equal((await f.definition.api.udp().close()).forced, false);
});
test("invalid multicast selectors fail before any bind", () => {
  for (const multicast of [
    {},
    null,
    { group: "127.0.0.1", interfaceAddress: "127.0.0.1" },
    { group: "239.1.2.3", interfaceAddress: "hostname" },
    { group: "ff02::1", interfaceAddress: "::1" },
  ])
    assert.throws(
      () =>
        openSelectedUdpReceiver(
          {
            localAddress: "127.0.0.1",
            localPort: 0,
            remote: { address: "127.0.0.1" },
            multicast,
          },
          NatNetError,
        ),
      (e) => e instanceof NatNetError && e.code === "input",
    );
});
test("shared queue overflow is visible and clears retained packets", async (t) => {
  const f = await fixture(t, { maxBufferedDatagrams: 1 });
  await send(f.sender, f.port, packet("full-frame"));
  await send(f.sender, f.port, packet("full-frame"));
  await new Promise((r) => setTimeout(r, 15));
  const r = await f.board.getActivity();
  assert.equal(r.status, "source-error");
  assert.equal(r.code, "capacity");
  assert.equal(f.definition.api.udp().stats().bufferedBytes, 0);
});
test("bitstream changes close the passive source instead of silently parsing a new version", async (t) => {
  const f = await fixture(t);
  await send(f.sender, f.port, packet("version-change"));
  const r = await f.board.getActivity();
  assert.equal(r.status, "source-error");
  assert.equal(r.code, "version");
  assert.equal(f.definition.api.udp().closed, true);
});
test("real UDP acquisition runs in the existing authorized worker/server without an SDK/backend", async () => {
  const p = await verifyOptiTrack();
  assert.equal(p.typedModels, true);
  assert.equal(p.exactNumericWire, true);
  assert.equal(p.optionalBackends, 0);
});
