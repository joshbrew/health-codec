import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { startHealthDemoWorker } from "../../health-codec-node/src/server.mjs";
import { connectHealthServer } from "../dist/api/remote.js";
import { encodeHealthWire } from "../dist/rpc/wire.js";
let host, client, scan;
let report;
try {
  host = await startHealthDemoWorker({
    moduleUrl: new URL(
      "../../health-codec-node/tests/clarius-server-fixture.mjs",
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
  client = await connectHealthServer(host.url, { token: host.token });
  scan = await client.start("scan", { kind: "rf", path: "other.raw" });
  const p = await scan.getProfile();
  assert.equal(p.status, "ok");
  assert.equal(p.data.profile.sampleSizeInBytes, 4);
  const r = await scan.getImaging();
  assert.equal(r.status, "ok");
  assert.equal(r.data.imaging.kind, "iq");
  assert.equal(r.data.imaging.index, 0);
  assert.equal(r.data.imaging.timestampNs, 9007199254740993n);
  assert.ok(r.data.imaging.samples instanceof Int16Array);
  assert.equal(r.raw.frame, r.data.imaging);
  assert.deepEqual(
    new Uint8Array(
      r.raw.frame.samples.buffer,
      r.raw.frame.samples.byteOffset,
      r.raw.frame.samples.byteLength,
    ),
    r.raw.frame.raw.subarray(8),
  );
  assert.equal((await scan.getPpg()).status, "unsupported");
  await assert.rejects(scan.command("transmit"), (e) => e.code === "forbidden");
  await scan.disconnect();
  scan = undefined;
  await client.close();
  client = undefined;
  assert.equal((await host.stats()).pending, 0);
  assert.equal((await host.close()).forced, false);
  host = undefined;
  report = {
    authenticatedWorkerHttp: true,
    hostRecordingAndKindPinned: true,
    nativeBigintAndTypedFrames: true,
    typedValuesAndRawPreserved: true,
    sharedSampleBufferAcrossHttp: false,
    commonImaging: true,
    cleanWorkerClose: true,
    deviceOpened: false,
    hardwareSdkImported: false,
  };
} finally {
  await scan?.disconnect().catch(() => {});
  await client?.close().catch(() => {});
  await host?.close();
}
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report));
