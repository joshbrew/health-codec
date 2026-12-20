import assert from "node:assert/strict";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
import { fixture } from "./neuroelectrics-nedf-source.mjs";
export async function proveNeuroelectricsNedfHttp() {
  const f = fixture(),
    directory = await mkdtemp(join(tmpdir(), "health-codec-nedf-http-")),
    path = join(directory, "original.nedf");
  await writeFile(path, f.bytes);
  const moduleUrl = new URL(
    "./neuroelectrics-nedf-server-fixture.mjs",
    import.meta.url,
  );
  moduleUrl.searchParams.set("path", path);
  let host, client, board;
  try {
    host = await startHealthDemoWorker({
      moduleUrl,
      ownerId: "fixture-owner",
      deviceIds: ["board"],
      allowedOrigins: [],
      sockets: false,
    });
    assert.equal(
      (
        await fetch(host.url, {
          method: "POST",
          body: encodeHealthWire({ operation: "describe" }),
        })
      ).status,
      401,
    );
    client = await connectHealthServer(host.url, { token: host.token });
    board = await client.start("board", { path: "not-selected" });
    const r = await board.getEeg();
    assert.equal(r.status, "ok");
    assert.equal(r.raw.source.targetUserId, "fixture-owner");
    assert.ok(r.raw.block.eeg[0].values instanceof Int32Array);
    assert.ok(r.raw.block.markers instanceof Uint32Array);
    assert.ok(
      r.raw.block.accelerometer.channels[0].values instanceof Int16Array,
    );
    assert.equal(r.raw.header.startTimestampMs, 1724760000000n);
    assert.equal(r.raw.block.stimulation.channels[0].values.length, 10);
    assert.deepEqual([...r.raw.block.markers], f.markers.slice(0, 5));
    const e = await board.getEvents();
    assert.equal(e.raw.block.firstSample, 5);
    assert.equal(e.data.events[0].clock.kind, "sample");
    const m = await board.getAccelerometer();
    assert.equal(m.raw.done, true);
    assert.equal(m.data.accelerometer.firstEegSample, 10);
    await assert.rejects(
      board.command("startStimulation", {}),
      (e) => e.code === "forbidden",
    );
    await board.disconnect();
    return {
      actualNodeFile: true,
      authenticatedWorkerHttp: true,
      exactNativeWords: true,
      fullRawTracks: true,
      headerBigintAndXml: true,
      countedClockOnly: true,
      finiteEof: true,
      canonicalWireOnly: true,
      optionalBackendsInstalled: 0,
      physicalHardware: false,
    };
  } finally {
    await board?.disconnect();
    await client?.close();
    await host?.close();
  }
}
