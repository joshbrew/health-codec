import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
export async function proveNirsitSnirfHttp(path) {
  const moduleUrl = new URL(
    "./obelab-snirf-server-fixture.mjs",
    import.meta.url,
  );
  moduleUrl.searchParams.set("path", path);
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
      path: "untrusted",
      subject: "/nirs2",
      expected: { subjectId: "synthetic-nirs2" },
    });
    const r = await session.getNirs({ start: 1, count: 3 });
    assert.equal(r.status, "ok");
    assert.equal(r.raw.subject.path, "/nirs1");
    assert.equal(r.raw.subject.metaDataTags.SubjectID, "synthetic-nirs1");
    assert.ok(r.raw.samples.values instanceof Float32Array);
    assert.deepEqual([...r.raw.samples.values], [2, 3, NaN, 5, 6, 7]);
    assert.equal(r.raw.time.unit, "ms");
    assert.deepEqual([...r.raw.time.raw], [100, 2]);
    assert.equal(r.raw.measurements[0].raw.moduleIndex, 6);
    assert.deepEqual([...r.raw.probe.wavelengths], [760, 850]);
    await assert.rejects(
      session.command("readDataset", { path: "/nirs2/vendor/exactCounter" }),
      (e) => e.code === "forbidden",
    );
    await session.disconnect();
    await client.close();
    client = undefined;
    assert.equal((await host.stats()).pending, 0);
    const close = await host.close();
    host = undefined;
    assert.equal(close.forced, false);
    return {
      actualHdf5Worker: true,
      authenticatedWorkerHttp: true,
      hostPathOwnerAndSubjectPins: true,
      canonicalTypedRaw: true,
      originalTimeUnitsAndPair: true,
      originalProbeAndMeasurementExtensions: true,
      remoteNativeCommandsDenied: true,
      cleanHostClose: true,
      physicalHardware: false,
      vendorRecording: false,
    };
  } finally {
    await session?.disconnect().catch(() => {});
    await client?.close().catch(() => {});
    await host?.close();
  }
}
