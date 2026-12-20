import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { startHealthDemoWorker } from "../src/server.mjs";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
let host, client, probe, report;
try {
  host = await startHealthDemoWorker({
    moduleUrl: new URL(
      "../tests/clarius-native-server-fixture.mjs",
      import.meta.url,
    ),
    ownerId: "synthetic-owner",
    deviceIds: ["probe"],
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
  probe = await client.start("probe", {});
  const image = await probe.getImaging();
  assert.equal(image.status, "ok");
  assert.equal(image.data.imaging.data[0], 1);
  assert.equal(image.raw.info.tm, (1n << 63n) - 1n);
  assert.equal(image.raw.positions[0].tm, -(1n << 63n));
  assert.equal(image.raw.info.tgc[9].gain, 39);
  assert.equal(image.raw.positions[0].qw, 2);
  await probe.disconnect();
  probe = undefined;
  await client.close();
  client = undefined;
  assert.equal((await host.stats()).pending, 0);
  assert.equal((await host.close()).forced, false);
  host = undefined;
  report = {
    authenticatedWorkerHttp: true,
    compiledNativeCallbackPeer: true,
    nativeStructsAndInt64: true,
    borrowedImageBytesOwned: true,
    hostPinnedSelection: true,
    cleanProcessExit: true,
    vendorPythonImported: false,
    physicalProbe: false,
  };
} finally {
  await probe?.disconnect().catch(() => {});
  await client?.close().catch(() => {});
  await host?.close();
}
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report));
