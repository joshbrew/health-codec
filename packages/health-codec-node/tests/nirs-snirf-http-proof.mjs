import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
export async function proveNirsHttp(path, family = "artinis") {
  const moduleUrl = new URL("./nirs-snirf-server-fixture.mjs", import.meta.url);
  moduleUrl.searchParams.set("path", path);
  moduleUrl.searchParams.set("family", family);
  let host, client, session;
  try {
    host = await startHealthDemoWorker({
      moduleUrl,
      ownerId: "authorized-owner",
      deviceIds: ["head"],
      sockets: false,
      allowedOrigins: [],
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
    session = await client.start("head", {
      path: "replacement",
      subject: "/nirs2",
      expected: { subjectId: "other" },
    });
    const r = await session.getNirs({ start: 1, count: 3 });
    assert.equal(r.status, "ok");
    assert.equal(r.raw.subject.path, "/nirs1");
    assert.equal(r.raw.subject.metaDataTags.SubjectID, "synthetic-nirs1");
    assert.ok(r.raw.samples.values instanceof Float32Array);
    assert.deepEqual([...r.raw.samples.values], [2, 3, NaN, 5, 6, 7]);
    assert.equal(r.raw.time.unit, "ms");
    assert.deepEqual([...r.raw.probe.wavelengths], [760, 850]);
    await assert.rejects(
      session.command("readDataset", { path: "/nirs2/vendor/exactCounter" }),
      (e) => e.code === "forbidden",
    );
    await session.disconnect();
    session = undefined;
    await client.close();
    client = undefined;
    assert.equal((await host.stats()).pending, 0);
    assert.equal((await host.close()).forced, false);
    host = undefined;
    return {
      actualReadonlyHdf5Worker: true,
      authenticatedWorkerHttp: true,
      hostPathSubjectAndOwnerPinned: true,
      rawTypedArraysAndClocks: true,
      cleanClose: true,
      physicalHardware: false,
      vendorRecording: false,
    };
  } finally {
    await session?.disconnect().catch(() => {});
    await client?.close().catch(() => {});
    await host?.close();
  }
}
