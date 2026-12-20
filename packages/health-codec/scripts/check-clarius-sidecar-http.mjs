import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { startHealthDemoWorker } from "../../health-codec-node/src/server.mjs";
import { connectHealthServer } from "../dist/api/remote.js";
import { encodeHealthWire } from "../dist/rpc/wire.js";
let host, client, imu, report;
try {
  host = await startHealthDemoWorker({
    moduleUrl: new URL(
      "../../health-codec-node/tests/clarius-sidecar-server-fixture.mjs",
      import.meta.url,
    ),
    ownerId: "synthetic-owner",
    deviceIds: ["imu"],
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
  imu = await client.start("imu", {
    magnetometerUnit: "gauss",
    path: "other.yml",
  });
  const r = await imu.getEvents();
  assert.equal(r.status, "ok");
  assert.equal(r.data.events.timestampNs, 9007199254740993n);
  assert.ok(Number.isNaN(r.data.events.gyroscope.x));
  assert.equal(r.data.events.magnetometer.unit, "unresolved");
  assert.equal(r.data.events.native.orientation.q0, 2);
  assert.equal(r.data.events.native.stationary, false);
  assert.equal(r.raw.record, r.data.events);
  await imu.disconnect();
  imu = undefined;
  await client.close();
  client = undefined;
  assert.equal((await host.stats()).pending, 0);
  assert.equal((await host.close()).forced, false);
  host = undefined;
  report = {
    authenticatedWorkerHttp: true,
    hostSourceAndUnitPolicyPinned: true,
    nativeBigintAndNaN: true,
    fullNativeRecord: true,
    commonEvents: true,
    cleanClose: true,
    hardwareSdkImported: false,
  };
} finally {
  await imu?.disconnect().catch(() => {});
  await client?.close().catch(() => {});
  await host?.close();
}
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report));
