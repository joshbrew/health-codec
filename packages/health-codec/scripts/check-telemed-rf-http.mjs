import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { startHealthDemoWorker } from "../../health-codec-node/src/server.mjs";
import { connectHealthServer } from "../dist/api/remote.js";
import { encodeHealthWire } from "../dist/rpc/wire.js";
let host, client, device, report;
try {
  host = await startHealthDemoWorker({
    moduleUrl: new URL(
      "../../health-codec-node/tests/telemed-rf-server-fixture.mjs",
      import.meta.url,
    ),
    ownerId: "synthetic-owner",
    deviceIds: ["rf"],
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
  device = await client.start("rf", {});
  assert.equal((await device.getProfile()).data.profile.format, "RF0004");
  const r = await device.getImaging(),
    f = r.data.imaging;
  assert.equal(r.status, "ok");
  assert.equal(f.kind, "iq");
  assert.equal(f.i[0], -32768);
  assert.equal(f.q[0], 6);
  assert.equal(f.header.rowTimestamps[0], 0xffffffff);
  assert.equal(f.header.rowTimestampUnit, "native-ticks");
  assert.equal(f.header.rowTimestampUnitSource, "caller");
  assert.equal(r.raw.frame.header.native.number_of_frames, 0);
  assert.deepEqual([...r.raw.frame.raw], [...f.raw]);
  assert.equal("timestamp" in f, false);
  const next = (await device.getImaging()).data.imaging;
  assert.deepEqual([...next.shape], [2, 1, 2]);
  await device.disconnect();
  device = undefined;
  await client.close();
  client = undefined;
  assert.equal((await host.stats()).pending, 0);
  assert.equal((await host.close()).forced, false);
  host = undefined;
  report = {
    authenticatedWorkerHttp: true,
    nativeHeaderAndTables: true,
    planarIq: true,
    unsignedClocks: true,
    changingLayout: true,
    commonImagingAndProfile: true,
    hostPinnedFileAndClockLabel: true,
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
