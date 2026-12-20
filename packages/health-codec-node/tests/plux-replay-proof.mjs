import assert from "node:assert/strict";
import { mkdtemp, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { connectPlux } from "health-codec-node/plux";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
export async function verifyPluxReplay(moduleUrl, pythonPath) {
  const probe = await connectPlux({
    pythonPath,
    modulePath: fileURLToPath(new URL("./fixtures/plux.py", moduleUrl)),
    path: "BTH00:11:22:78:00:80",
    deviceClass: "MemoryDev",
  });
  let selected;
  try {
    selected = (await probe.getSessions())[0];
  } finally {
    await probe.close();
  }
  const directory = await mkdtemp(join(tmpdir(), "health-codec-plux-replay-")),
    headerPath = join(directory, "selected.healthwire");
  await writeFile(headerPath, encodeHealthWire(selected));
  moduleUrl.searchParams.set("pythonPath", pythonPath);
  moduleUrl.searchParams.set("headerPath", headerPath);
  let host, client;
  try {
    host = await startHealthDemoWorker({
      moduleUrl,
      ownerId: "fixture-owner",
      deviceIds: ["stored"],
      resourceKeys: { stored: "selected-plux-replay" },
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
    const stored = await client.start("stored");
    // The default host ignores remote SDK selection and uses its own pinned setup.
    await stored.setup({ path: "other" });
    const d = await stored.command("describe");
    assert.equal(d.data.sensorOrigin, "stored-session");
    assert.equal(d.data.properties.path, "BTH00:11:22:78:00:80");
    assert.equal(
      d.data.sensors.get(3).characteristics.futureInteger,
      9223372036854775807n,
    );
    assert.equal(d.data.replay.session.startTime.utcOffsetSeconds, null);
    await assert.rejects(stored.command("getBattery"));
    const stream = stored.stream("ecg"),
      first = await stream.next();
    assert.deepEqual([...first.value.raw.sequences], [0n, 1n, 2n]);
    assert.equal(first.value.raw.liveEvents[0].nativeType, "CalibrationData");
    await stream.return();
    const second = await stored.getEcg();
    assert.deepEqual([...second.raw.sequences], [3n, 4n, 5n]);
    const sequences = [...first.value.raw.sequences, ...second.raw.sequences];
    let ended = false;
    for await (const r of stored.stream("ecg")) {
      assert.ok(r.raw.samples instanceof Uint16Array);
      assert.ok(r.raw.sequences instanceof BigUint64Array);
      assert.equal(r.raw.clock, "stored-session-frame-sequence-no-utc");
      assert.ok(r.data.ecg.channels[0].updated instanceof Uint8Array);
      assert.equal(r.raw.replay.startTime.microsecond, 123456);
      sequences.push(...r.raw.sequences);
      ended = r.raw.replay.ended;
    }
    assert.deepEqual(
      sequences,
      Array.from({ length: 17 }, (_, i) => BigInt(i)),
    );
    assert.equal(ended, true);
    assert.equal((await stored.getEcg()).raw.replay.ended, true);
  } finally {
    await client?.close();
    await host?.close();
  }
}
