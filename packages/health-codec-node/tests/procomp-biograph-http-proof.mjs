import assert from "node:assert/strict";
import { mkdtemp, writeFile, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve, dirname, basename } from "node:path";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
import { fixture } from "./procomp-biograph-source.mjs";
export async function proveBioGraphHttp() {
  const directory = await mkdtemp(
      join(tmpdir(), "health-codec-biograph-http-"),
    ),
    path = join(directory, "channel.txt"),
    intervalPath = join(directory, "interval.txt"),
    log = join(directory, "accepted.jsonl"),
    f = fixture();
  await writeFile(path, f.bytes);
  await writeFile(
    intervalPath,
    fixture({ mode: "interval", rows: [".25,800", ".25,810", "1.1,850"] })
      .bytes,
  );
  const moduleUrl = new URL(
    "./procomp-biograph-server-fixture.mjs",
    import.meta.url,
  );
  moduleUrl.searchParams.set("channel", path);
  moduleUrl.searchParams.set("interval", intervalPath);
  moduleUrl.searchParams.set("log", log);
  let host, client, channel, interval, close;
  try {
    host = await startHealthDemoWorker({
      moduleUrl,
      ownerId: "fixture-owner",
      deviceIds: ["channel", "interval"],
      allowedOrigins: [],
      sockets: false,
    });
    const unauthorized = await fetch(host.url, {
      method: "POST",
      body: encodeHealthWire({ operation: "list" }),
    });
    assert.equal(unauthorized.status, 401);
    client = await connectHealthServer(host.url, { token: host.token });
    channel = await client.start("channel", {
      path: "not-selected",
      source: { targetUserId: "other" },
      parser: { mode: "interval" },
    });
    const first = await channel.getPpg();
    assert.equal(first.status, "ok");
    assert.equal(first.raw.source.targetUserId, "fixture-owner");
    assert.deepEqual(first.raw.header.lines, f.lines);
    assert.deepEqual(first.raw.rows[0].cells, ["0.000", " +1.2500e+0 "]);
    assert.equal(first.raw.rows[0].value, 1.25);
    assert.equal(first.data.ppg.unit, null);
    assert.equal(first.data.ppg.sampleRateHz, null);
    const afterFirst = (await readFile(log, "utf8"))
      .trim()
      .split("\n")
      .map(JSON.parse);
    assert.equal(afterFirst.length, 1);
    assert.equal(afterFirst[0].owner, "fixture-owner");
    const end = await channel.getPpg();
    assert.equal(end.raw.done, true);
    assert.equal(end.raw.rows[0].index, 2);
    await assert.rejects(
      channel.command("readBytes", { offset: 0, length: 100 }),
      (e) => e.code === "forbidden",
    );
    interval = await client.start("interval", {});
    const all = [];
    let intervalClock;
    for await (const r of interval.stream("hrv")) {
      intervalClock = r.raw.clockId;
      assert.equal(r.raw.source.targetUserId, "fixture-owner");
      all.push(...r.raw.rows.map((row) => [row.timeSeconds, row.value]));
    }
    assert.deepEqual(all, [
      [0.25, 800],
      [0.25, 810],
      [1.1, 850],
    ]);
    assert.notEqual(first.raw.clockId, intervalClock);
    await channel.disconnect();
    await interval.disconnect();
    await client.close();
    client = undefined;
    const accepted = (await readFile(log, "utf8"))
      .trim()
      .split("\n")
      .map(JSON.parse);
    assert.ok(accepted.every((x) => x.owner === "fixture-owner"));
    assert.equal(accepted.flatMap((x) => x.rows).length, 6);
    assert.equal((await host.stats()).pending, 0);
    close = await host.close();
    host = undefined;
    assert.equal(close.forced, false);
    return {
      actualNodeFiles: true,
      authenticatedWorkerHttp: true,
      sourceAndLayoutPinned: true,
      originalHeadersAndCells: true,
      relativeSecondsOnly: true,
      intervalDuplicates: true,
      finiteEof: true,
      awaitedBusinessHook: true,
      noRemoteNativeCommands: true,
      canonicalWireOnly: true,
      cleanHostClose: true,
      optionalBackendsInstalled: 0,
      physicalHardware: false,
      unicode: first.raw.header.lines[2],
    };
  } finally {
    await channel?.disconnect().catch(() => {});
    await interval?.disconnect().catch(() => {});
    await client?.close().catch(() => {});
    await host?.close();
    assert.equal(dirname(resolve(directory)), resolve(tmpdir()));
    assert.ok(basename(directory).startsWith("health-codec-biograph-http-"));
    await rm(directory, { recursive: true, force: true });
  }
}
