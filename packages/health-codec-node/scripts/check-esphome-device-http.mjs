import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { startHealthDemoWorker } from "../src/server.mjs";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
import { startEsphomePeer } from "../tests/esphome-test-peer.mjs";
import { selectedFixture } from "../tests/esphome-selected-fixture.mjs";
const p = await startEsphomePeer(selectedFixture());
let host, client, device;
try {
  const url = new URL(
    "../tests/esphome-device-server-fixture.mjs",
    import.meta.url,
  );
  url.searchParams.set("port", String(p.options.port));
  host = await startHealthDemoWorker({
    moduleUrl: url,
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
  assert.equal(r.data.heartRate.state, 0);
  assert.equal(r.raw.entity.data.unit_of_measurement, "bpm");
  assert.ok(r.raw.raw.wireBytes instanceof Uint8Array);
  assert.ok(r.raw.raw.event.message.raw.bytes instanceof Uint8Array);
  assert.equal(r.raw.raw.source.targetUserId, "participant");
  assert.equal((await device.getProfile({})).data.profile.catalog.length, 5);
  assert.equal((await device.getDevices({})).data.devices.name, "fixture");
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
    nativeGettersAndCatalog: true,
    nativeWireBytesAndSource: true,
    metadataUnitsSeparate: true,
    unlistedActuationDenied: true,
    cleanClose: true,
    independentNoisePeer: true,
    physicalEsphome: false,
  };
  if (process.argv[2])
    await writeFile(process.argv[2], JSON.stringify(proof, null, 2) + "\n");
  console.log(JSON.stringify(proof));
} finally {
  await device?.disconnect();
  await client?.close();
  await host?.close();
  await p.close();
}
