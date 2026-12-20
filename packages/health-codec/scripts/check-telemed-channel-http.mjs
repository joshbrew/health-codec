import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { startHealthDemoWorker } from "../../health-codec-node/src/server.mjs";
import { connectHealthServer } from "../dist/api/remote.js";
import { encodeHealthWire } from "../dist/rpc/wire.js";
let host, client, device, report;
try {
  host = await startHealthDemoWorker({
    moduleUrl: new URL(
      "../../health-codec-node/tests/telemed-channel-server-fixture.mjs",
      import.meta.url,
    ),
    ownerId: "synthetic-owner",
    deviceIds: ["channel"],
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
  device = await client.start("channel", {});
  const profile = await device.getProfile();
  assert.equal(profile.data.profile.format, "CH0001");
  const r = await device.getImaging();
  assert.equal(r.status, "ok");
  assert.equal(r.data.imaging.samples[0], -32768);
  assert.equal(r.raw.header.native.SampleBitCount, 16);
  assert.equal(r.raw.frame.raw[1], 128);
  assert.equal("timestamp" in r.raw.frame, false);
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
    signedSamplesAndRaw: true,
    commonImagingAndProfile: true,
    hostPinnedFile: true,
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
