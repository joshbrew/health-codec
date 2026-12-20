import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { startHealthDemoWorker } from "../../health-codec-node/src/server.mjs";
import { connectHealthServer } from "../dist/api/remote.js";
let host, client, run;
let report;
const { encodeHealthWire } = await import("../dist/rpc/wire.js");
try {
  host = await startHealthDemoWorker({
    moduleUrl: new URL(
      "../../health-codec-node/tests/openlifu-export-server-fixture.mjs",
      import.meta.url,
    ),
    ownerId: "synthetic-owner",
    deviceIds: ["run"],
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
  run = await client.start("run", { text: '{"note":"remote replacement"}' });
  const r = await run.getEvents();
  assert.equal(r.status, "ok");
  assert.equal(r.data.events.note, "host-selected");
  assert.equal(r.data.events.success_flag, false);
  assert.equal(r.data.events.counter, 9007199254740993n);
  assert.ok(Number.isNaN(r.data.events.extra));
  assert.equal(r.raw.kind, "run");
  assert.ok(r.raw.raw.includes("9007199254740993"));
  assert.equal((await run.getPpg()).status, "unsupported");
  await assert.rejects(run.command("transmit"), (e) => e.code === "forbidden");
  await run.disconnect();
  run = undefined;
  await client.close();
  client = undefined;
  assert.equal((await host.stats()).pending, 0);
  assert.equal((await host.close()).forced, false);
  host = undefined;
  report = {
    authenticatedWorkerHttp: true,
    hostSelectedTextPinned: true,
    nativeBigintAndNaN: true,
    typedRawText: true,
    commonRunEvents: true,
    cleanWorkerClose: true,
    deviceOpened: false,
    planningRuntimeImported: false,
  };
} finally {
  await run?.disconnect().catch(() => {});
  await client?.close().catch(() => {});
  await host?.close();
}
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report));
