import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { startHealthDemoWorker } from "../../health-codec-node/src/server.mjs";
import { connectHealthServer } from "../dist/api/remote.js";
import { encodeHealthWire } from "../dist/rpc/wire.js";
let host, client, device, proof;
try {
  host = await startHealthDemoWorker({
    moduleUrl: new URL(
      "../../health-codec-node/tests/circular-server-fixture.mjs",
      import.meta.url,
    ),
    ownerId: "synthetic-owner",
    deviceIds: ["ring"],
    resourceKeys: { ring: "phone-store" },
    allowedOrigins: [],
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
  assert.equal((await device.getProfile()).data.profile.hrvRecord, "hrvRmssd");
  const h = await device.getHrv({ fromTimeMs: 0, toTimeMs: 3000 });
  assert.equal(h.status, "ok");
  assert.equal(h.raw.metric, "hrvRmssd");
  assert.equal(h.raw.changes[0].record.value, 31.25);
  const t = await device.getTemperature({ fromTimeMs: 0, toTimeMs: 3000 });
  assert.equal(t.status, "ok");
  assert.ok(t.raw.changes[0].record.deltasCelsius instanceof Float64Array);
  assert.equal(t.raw.changes[0].record.deltasCelsius[0], -0.25);
  assert.equal(t.raw.originAppIds[0], "observed.circular.publisher");
  const a = await device.getActivity({ fromTimeMs: 0, toTimeMs: 3000 });
  assert.equal(a.raw.changes[0].record.laps[0].lengthMeters, 0);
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
    nativeHrvStatistic: true,
    typedSkinDeltas: true,
    nativeExercise: true,
    hostPinnedPublisher: true,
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
