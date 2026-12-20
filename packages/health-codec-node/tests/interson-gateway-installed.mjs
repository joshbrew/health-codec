import assert from "node:assert/strict";
import { createServer } from "node:net";
import { createHealthApi } from "health-codec/api";
import { intersonOpenIgtLinkDevice } from "health-codec-node/interson";
import { intersonWire } from "./interson-wire-fixture.mjs";
const sockets = new Set(),
  server = createServer((s) => {
    sockets.add(s);
    s.on("error", () => {});
    s.once("close", () => sockets.delete(s));
    s.end(intersonWire({ endian: "big" }));
  });
await new Promise((r) => server.listen(0, "127.0.0.1", r));
let d;
try {
  d = createHealthApi({
    rf: intersonOpenIgtLinkDevice({
      host: "127.0.0.1",
      port: server.address().port,
      deviceName: "SelectedRF",
      format: "simpli-array-sdk2-rf",
    }),
  }).device("rf");
  await d.start({});
  const r = await d.getImaging();
  assert.equal(r.status, "ok");
  assert.equal(r.data.imaging.samples[0], -32768);
  assert.equal(r.raw.native.message.endian, "big");
  assert.equal(r.raw.native.message.header.timestamp.raw, 0x12345678ffffffffn);
  await d.disconnect();
  assert.equal(d.api.lastCloseResult.forced, false);
  console.log(
    JSON.stringify({
      actualLoopbackTcp: true,
      commonImaging: true,
      originalWireAndClock: true,
      cleanClose: true,
      optionalBackendsInstalled: false,
      vendorSdk: false,
    }),
  );
} finally {
  await d?.disconnect();
  for (const s of sockets) s.destroy();
  await new Promise((r) => server.close(r));
}
