import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { startHealthDemoWorker } from "../../health-codec-node/src/server.mjs";
import { connectHealthServer } from "../dist/api/remote.js";
import { encodeHealthWire } from "../dist/rpc/wire.js";
let host, client, device;
try {
  host = await startHealthDemoWorker({
    moduleUrl: new URL(
      "../../health-codec-node/tests/esphome-events-server-fixture.mjs",
      import.meta.url,
    ),
    ownerId: "owner",
    deviceIds: ["node"],
    resourceKeys: { node: "node" },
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
  device = await client.start("node", {});
  const r = await device.getHeartRate({});
  assert.equal(r.status, "ok");
  assert.equal(r.data.heartRate.value, 0);
  assert.equal(r.raw.kind, "state");
  assert.ok(r.raw.raw.bytes instanceof Uint8Array);
  assert.equal(r.raw.raw.source.targetUserId, "participant");
  let p;
  for (let i = 0; i < 100; i++) {
    p = await device.getProfile({});
    if (p.data.profile.entities.heartRate.data.value === null) break;
    await new Promise((r) => setTimeout(r, 2));
  }
  assert.equal(p.data.profile.entities.heartRate.data.value, null);
  assert.equal(p.data.profile.entities.heartRate.data.uom, undefined);
  assert.equal(p.data.profile.metadata.heartRate.data.uom, "bpm");
  assert.equal(p.data.profile.entities.sleep.data.value, "");
  await assert.rejects(
    () => device.command("turnOn", {}),
    (e) => e.code === "forbidden",
  );
  await device.disconnect();
  device = undefined;
  await client.close();
  client = undefined;
  assert.equal((await host.stats()).pending, 0);
  assert.equal((await host.close()).forced, false);
  host = undefined;
  const proof = {
    authenticatedWorkerHttp: true,
    unauthorizedRejected: true,
    currentAndLiveCacheNativeKinds: true,
    originalWireBytesAndSource: true,
    separateMetadata: true,
    unlistedActuationDenied: true,
    cleanClose: true,
    physicalEsphome: false,
  };
  if (process.argv[2])
    await writeFile(process.argv[2], JSON.stringify(proof, null, 2) + "\n");
  console.log(JSON.stringify(proof));
} finally {
  await device?.disconnect();
  await client?.close();
  await host?.close();
}
