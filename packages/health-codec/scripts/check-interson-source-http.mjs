import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { startHealthDemoWorker } from "../../health-codec-node/src/server.mjs";
import { connectHealthServer } from "../dist/api/remote.js";
import { encodeHealthWire } from "../dist/rpc/wire.js";
let host, client, device, report;
try {
  host = await startHealthDemoWorker({
    moduleUrl: new URL(
      "../../health-codec-node/tests/interson-server-fixture.mjs",
      import.meta.url,
    ),
    ownerId: "synthetic-owner",
    deviceIds: ["scan"],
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
  client = await connectHealthServer(host.url, {
    token: host.token,
    maxResponseBytes: 16 * 1024 ** 2,
  });
  device = await client.start("scan", {});
  assert.equal((await device.getProfile()).data.profile.lines, 127);
  const r = await device.getImaging();
  assert.equal(r.status, "ok");
  assert.equal(r.data.imaging.samples[0], -32768);
  assert.equal(r.raw.native.message.header.timestamp.raw, 0x12345678ffffffffn);
  assert.equal(r.raw.native.message.endian, "big");
  assert.deepEqual([...r.raw.native.message.pixelBytes.slice(0, 2)], [128, 0]);
  assert.deepEqual([...r.data.imaging.raw.slice(0, 2)], [0, 128]);
  await device.disconnect();
  device = undefined;
  await client.close();
  client = undefined;
  assert.equal((await host.stats()).pending, 0);
  assert.equal((await host.close()).forced, false);
  host = undefined;
  report = {
    authenticatedWorkerHttp: true,
    actualLoopbackTcp: true,
    signed16: true,
    nativeWireAndClock: true,
    sourceAndNormalizedEndianPreserved: true,
    commonProfileImaging: true,
    hostPinnedEndpoint: true,
    cleanClose: true,
    vendorSdk: false,
    physicalHardware: false,
  };
} finally {
  await device?.disconnect().catch(() => {});
  await client?.close().catch(() => {});
  await host?.close();
}
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report));
