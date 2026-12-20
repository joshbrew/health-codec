import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { startHealthDemoWorker } from "../../health-codec-node/src/server.mjs";
import { connectHealthServer } from "../dist/api/remote.js";
import { encodeHealthWire } from "../dist/rpc/wire.js";
let host, client, probe, report;
try {
  host = await startHealthDemoWorker({
    moduleUrl: new URL(
      "../../health-codec-node/tests/clarius-cast-server-fixture.mjs",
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
  const r = await probe.getEvents();
  assert.equal(r.status, "ok");
  assert.equal(r.data.events.position.tm, 9007199254740993n);
  assert.ok(Number.isNaN(r.raw.position.gx));
  assert.equal(r.raw.position.qw, 2);
  await probe.disconnect();
  probe = undefined;
  await client.close();
  client = undefined;
  assert.equal((await host.stats()).pending, 0);
  assert.equal((await host.close()).forced, false);
  host = undefined;
  report = {
    authenticatedWorkerHttp: true,
    nativeBigintAndNaN: true,
    fullNativeRecord: true,
    commonEvents: true,
    cleanClose: true,
    hardwareSdkImported: false,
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
