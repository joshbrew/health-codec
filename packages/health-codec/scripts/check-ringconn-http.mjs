import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { startHealthDemoWorker } from "../../health-codec-node/src/server.mjs";
import { connectHealthServer } from "../dist/api/remote.js";
import { encodeHealthWire } from "../dist/rpc/wire.js";
let host, client, device, proof;
try {
  host = await startHealthDemoWorker({
    moduleUrl: new URL(
      "../../health-codec-node/tests/ringconn-server-fixture.mjs",
      import.meta.url,
    ),
    ownerId: "synthetic-owner",
    deviceIds: ["ring"],
    allowedOrigins: [],
    resourceKeys: { ring: "phone-store" },
    sockets: false,
  });
  assert.equal(
    (
      await fetch(host.url, {
        method: "POST",
        body: encodeHealthWire({ operation: "list" }),
      })
    ).status,
    401,
  );
  client = await connectHealthServer(host.url, { token: host.token });
  device = await client.start("ring", {});
  const p = await device.getProfile();
  assert.equal(p.data.profile.provider, "health-connect");
  const r = await device.getTemperature({ fromTimeMs: 0, toTimeMs: 3000 });
  assert.equal(r.status, "ok");
  const rec = r.raw.changes[0].record;
  assert.equal(rec.deltasCelsius instanceof Float64Array, true);
  assert.deepEqual([...rec.deltasCelsius], [-0.5, 0, 0.75]);
  assert.equal(rec.origin.appId, "selected.ring.publisher");
  assert.equal(r.raw.originAppIds[0], "selected.ring.publisher");
  await device.disconnect();
  device = undefined;
  await client.close();
  client = undefined;
  assert.equal((await host.stats()).pending, 0);
  assert.equal((await host.close()).forced, false);
  host = undefined;
  proof = {
    authenticatedWorkerHttp: true,
    unauthorizedRejected: true,
    typedSkinDeltas: true,
    nativePublisherScope: true,
    cleanClose: true,
    syntheticBridge: true,
    physicalRing: false,
  };
} finally {
  await device?.disconnect().catch(() => {});
  await client?.close().catch(() => {});
  await host?.close();
}
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(proof, null, 2) + "\n");
console.log(JSON.stringify(proof));
