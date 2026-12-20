import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
import { database } from "./heartmath-emdb-fixture.mjs";
export async function proveEmWaveDatabaseHttp(python) {
  const f = await database(python),
    moduleUrl = new URL("./heartmath-emdb-server-fixture.mjs", import.meta.url);
  moduleUrl.searchParams.set("path", f.path);
  moduleUrl.searchParams.set("python", python);
  let host, client, session;
  try {
    host = await startHealthDemoWorker({
      moduleUrl,
      ownerId: "fixture-owner",
      deviceIds: ["session"],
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
    session = await client.start("session", {
      path: "untrusted",
      parser: { expected: { clientRecId: 8 } },
      source: { targetUserId: "other" },
    });
    const a = await session.getHrv();
    assert.equal(a.status, "ok");
    assert.equal(a.raw.source.targetUserId, "fixture-owner");
    assert.equal(a.raw.metadata.native.TestRecID, 9007199254740993n);
    assert.equal(a.raw.metadata.native.ClientRecID, 7n);
    assert.equal(a.raw.metadata.native.Title, "Zoë 東京");
    assert.ok(a.raw.tracks.LiveIBI.values instanceof Int32Array);
    assert.ok(a.raw.tracks.Pulse.values instanceof Uint16Array);
    assert.ok(a.raw.tracks.LiveIBI.bytes instanceof Uint8Array);
    assert.deepEqual([...a.data.hrv.liveIbi.native.values], [800, 0]);
    assert.equal(a.data.hrv.liveIbi.unit, null);
    assert.equal(a.data.hrv.sampledIbi.sampleRateHz, null);
    assert.notEqual(a.data.hrv.liveIbi.clockId, a.data.hrv.sampledIbi.clockId);
    const p = await session.getPpg();
    assert.equal(p.data.ppg.native.firstIndex, 2);
    assert.deepEqual([...p.data.ppg.native.values], [65535, 42]);
    const end = await session.getHrv();
    assert.equal(end.raw.done, true);
    assert.deepEqual([...end.raw.tracks.LiveIBI.values], [-2147483648]);
    await assert.rejects(
      session.command("readBytes", {
        field: "Password",
        offset: 0,
        length: 100,
      }),
      (e) => e.code === "forbidden",
    );
    await assert.rejects(
      session.command("sql", { query: "SELECT * FROM Client" }),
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
      actualSQLiteDatabase: true,
      authenticatedWorkerHttp: true,
      signed64NativeIds: true,
      originalTypedWordsAndBytes: true,
      distinctIbiClocks: true,
      hostPathOwnerAndSessionPins: true,
      noRemoteSqlOrNativeCommands: true,
      finiteEof: true,
      cleanHostClose: true,
      canonicalWireOnly: true,
      optionalPackagesInstalled: 0,
      externalPythonRequired: true,
      physicalHardware: false,
      vendorDatabase: false,
      unicode: a.raw.metadata.native.Title,
    };
  } finally {
    await session?.disconnect().catch(() => {});
    await client?.close().catch(() => {});
    await host?.close();
    await f.close();
  }
}
