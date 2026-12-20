import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
export async function verifyNeuroelectrics() {
  const host = await startHealthDemoWorker({
    moduleUrl: new URL("./neuroelectrics-server-fixture.mjs", import.meta.url),
    ownerId: "fixture-owner",
    deviceIds: ["board"],
    allowedOrigins: [],
    sockets: false,
  });
  let client, board;
  try {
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
    board = await client.start("board", {});
    const r = await board.getEeg();
    assert.equal(r.status, "ok");
    assert(r.data.eeg.channels[0].values instanceof Float64Array);
    assert.deepEqual([...r.data.eeg.channels[0].values], [1.25, -2500]);
    assert.equal(r.raw.columns.length, 8);
    assert.equal(r.raw.rows[0].cells[0], "001.25");
    assert(r.raw.layout.info.text.includes("Custom note: keep:colon"));
    const motion = await board.getAccelerometer();
    assert.equal(motion.status, "ok");
    assert.equal(motion.data.accelerometer.sampleRateHz, 100);
    const events = await board.getEvents();
    assert.equal(events.status, "ok");
    assert.deepEqual(events.data.events, [
      {
        clock: { kind: "utc-ms", timeMs: 1724760000002 },
        code: { system: "neuroelectrics-nic-marker", value: 255 },
      },
    ]);
    let count = 0;
    for await (const v of board.stream("eeg")) {
      assert.equal(v.status, "ok");
      count += v.raw.sampleCount;
    }
    assert.equal(count, 3);
    await board.disconnect();
    return {
      workerHttp: true,
      ownedFloat64: true,
      fullMetadata: true,
      canonicalEvents: true,
      finiteEof: true,
      optionalBackends: 0,
      physicalHardware: false,
    };
  } finally {
    await board?.disconnect();
    await client?.close();
    await host.close();
  }
}
