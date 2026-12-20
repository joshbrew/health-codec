import assert from "node:assert/strict";
import { mendiDevice, decodeMendiMessage } from "health-codec/local/mendi";
import { createHealthApi } from "health-codec/api";
import { mendiGattFixture } from "./mendi-gatt.mjs";
import { proveMendiHttp } from "./mendi-http-proof.mjs";
const f = mendiGattFixture({
    onStart: (kind, { emit }) => {
      if (kind === "frame") emit(kind, [64, 5]);
    },
  }),
  d = createHealthApi({
    head: mendiDevice({
      ...f.options,
      controls: ["optical"],
      enableOpticalOnStart: true,
    }),
  }).device("head");
await d.start({});
const c = d.api.connection(),
  r = await d.getNirs();
assert.equal(r.data.nirs.channels.left.ir, 5);
assert.equal(r.raw.packet.kind, "frame");
assert.equal(c.identity.firmware, "fixture-v4");
await d.disconnect();
assert.equal((await c.close()).linkClosed, true);
assert.deepEqual(
  f.state.writes.map(
    (w) => decodeMendiMessage("sensor", Uint8Array.from(w.bytes)).value.read,
  ),
  [true, false],
);
const http = await proveMendiHttp();
console.log(
  JSON.stringify({
    installedCommonAndNativeSession: true,
    typedRawAndIdentity: true,
    explicitOpticalAndBalancedDisable: true,
    cleanClose: true,
    ...http,
  }),
);
