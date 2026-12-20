import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { startHealthDemoWorker } from "../../health-codec-node/src/server.mjs";
import { connectHealthServer } from "../dist/api/remote.js";
import { encodeHealthWire } from "../dist/rpc/wire.js";
let host, client, device, proof;
try {
  host = await startHealthDemoWorker({
    moduleUrl: new URL(
      "../../health-codec-node/tests/samsung-history-server-fixture.mjs",
      import.meta.url,
    ),
    ownerId: "synthetic-owner",
    deviceIds: ["phone"],
    resourceKeys: { phone: "phone-store" },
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
  device = await client.start("phone", {});
  assert.equal((await device.getProfile()).data.profile.metrics.length, 17);
  const a = await device.getActivity({
    fromTimeMs: 0,
    toTimeMs: Date.UTC(2026, 11, 1),
    record: "basalMetabolicRate",
  });
  assert.equal(a.status, "ok");
  assert.equal(a.raw.changes[0].record.unit, "W");
  const p = await device.getBloodPressure({
    fromTimeMs: 0,
    toTimeMs: Date.UTC(2026, 11, 1),
  });
  assert.equal(p.status, "ok");
  assert.equal(p.raw.changes[0].record.systolic, 120.5);
  assert.equal(p.raw.changes[0].record.diastolic, 80.5);
  assert.equal(p.raw.originAppIds[0], "org.healthcodec.fixtures");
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
    pairedPressure: true,
    bmrRemainsWatts: true,
    hostPinnedPublisher: true,
    cleanClose: true,
    syntheticSdkShapes: true,
    directDataSdk: false,
    physicalSamsung: false,
  };
} finally {
  await device?.disconnect().catch(() => {});
  await client?.close().catch(() => {});
  await host?.close();
}
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(proof, null, 2) + "\n");
console.log(JSON.stringify(proof));
