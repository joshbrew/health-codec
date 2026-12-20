import test from "node:test";
import assert from "node:assert/strict";
import { createSocket } from "node:dgram";
import { moticonUdpDeviceNode } from "../src/moticon.mjs";
import { createHealthApi } from "health-codec/api";
import { source, layout } from "../../health-codec/tests/fixtures/moticon.mjs";
import { verifyMoticon } from "./moticon-proof.mjs";
const bind = (s) =>
  new Promise((r) => s.bind(0, "127.0.0.1", () => r(s.address().port)));
const send = (s, p, text) =>
  new Promise((r, j) =>
    s.send(new TextEncoder().encode(text), p, "127.0.0.1", (e) =>
      e ? j(e) : r(),
    ),
  );
async function fixture(t, udp = {}) {
  const sender = createSocket("udp4"),
    remotePort = await bind(sender),
    base = moticonUdpDeviceNode(
      { force: true, profile: true },
      {
        source,
        layout,
        udp: {
          localAddress: "127.0.0.1",
          localPort: 0,
          remote: { address: "127.0.0.1", port: remotePort },
          ...udp,
        },
      },
    ),
    d = createHealthApi({ d: base }).device("d");
  t.after(() => new Promise((r) => sender.close(r)));
  t.after(() => d.disconnect());
  await d.start({});
  return { sender, base, d, port: base.api.udp().address().port };
}
test("real UDP peer selection precedes parse and preserves raw packet bytes", async (t) => {
  const f = await fixture(t),
    other = createSocket("udp4");
  t.after(() => new Promise((r) => other.close(r)));
  await bind(other);
  await send(other, f.port, "bad");
  await send(f.sender, f.port, "12.5 120 -0");
  const r = await f.d.getForce();
  assert.equal(r.status, "ok");
  assert.equal(r.data.force.channels[0].values[0], 120);
  assert.equal(f.base.api.udp().stats().rejectedPeers, 1);
});
test("UDP ring overflow fails visibly rather than dropping sensor packets", async (t) => {
  const f = await fixture(t, { maxBufferedDatagrams: 1 });
  await send(f.sender, f.port, "12.5 120 -0");
  await send(f.sender, f.port, "12.6 130 0");
  await new Promise((r) => setTimeout(r, 15));
  const r = await f.d.getForce();
  assert.equal(r.status, "source-error");
  assert.equal(r.code, "capacity");
});
test("real acquisition worker/HTTP supports file and UDP routes without optional backend", async () => {
  assert.equal((await verifyMoticon()).actualUdp, true);
});
