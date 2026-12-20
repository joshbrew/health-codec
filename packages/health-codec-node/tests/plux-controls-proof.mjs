import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
export async function verifyPluxControls(moduleUrl, pythonPath) {
  moduleUrl.searchParams.set("pythonPath", pythonPath);
  let host, client;
  try {
    host = await startHealthDemoWorker({
      moduleUrl,
      ownerId: "fixture-owner",
      deviceIds: ["sensor", "resettable"],
      resourceKeys: {
        sensor: "selected-control-plux",
        resettable: "selected-reset-plux",
      },
      sockets: false,
      allowedOrigins: [],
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
    const d = await client.start("sensor");
    await assert.rejects(d.command("reset"));
    await assert.rejects(d.command("deleteAllSessions"));
    const output = await d.command("setDOut", { state: true });
    assert.equal(output.data.operation, "setDOut");
    assert.equal(output.data.request.state, true);
    assert.equal(output.data.nativeResult, null);
    assert.equal((await d.command("stop")).data.stopReturned, true);
    const batch = await d.command("read", { maxFrames: 4096 });
    assert.ok(batch.data.samples instanceof Uint16Array);
    assert.ok(batch.data.sequences instanceof BigUint64Array);
    assert.equal(batch.data.bufferedFrames, 0);
    const calendar = {
      year: 2026,
      month: 11,
      day: 3,
      hour: 4,
      minute: 5,
      second: 6,
      microsecond: 456789,
      fold: 0,
      utcOffsetSeconds: null,
    };
    assert.deepEqual(
      { ...(await d.command("setTime", calendar)).data.request },
      calendar,
    );
    const schedule = await d.command("addSchedule", {
      startTime: 1,
      duration: 30,
      baseFreq: 250.5,
      sources: [{ port: 3, freqDivisor: 2 }],
      text: "HTTP fixture",
    });
    assert.equal(schedule.data.request.nSessions, 1);
    assert.equal(schedule.data.request.repeatPeriod, 0);
    assert.equal(schedule.data.request.baseFreq, 250.5);
    assert.equal(
      (await d.command("deleteSchedule", { startTime: 1 })).data.request,
      1,
    );
    const invalid = await d.command("start", { path: "other" });
    assert.equal(invalid.status, "source-error");
    assert.equal(invalid.code, "input");
    await d.command("start");
    const r = await d.getEcg();
    assert.equal(r.data.ecg.baseFreq, 250.5);
    assert.equal(r.raw.epoch, 2);
    const described = await d.command("describe");
    assert.equal(described.data.properties.path, "BTH00:11:22:79:02:a0");
    assert.deepEqual(
      described.data.properties.controlCalls.map((c) => c.method),
      ["setDOut", "setTime", "addSchedule", "deleteSchedule"],
    );
    const resettable = await client.start("resettable");
    await resettable.command("stop");
    await resettable.command("read", { maxFrames: 4096 });
    assert.equal((await resettable.command("reset")).data.sdkReturned, true);
    assert.equal((await resettable.getEcg()).status, "setup-required");
    await client.start("resettable");
    assert.deepEqual(
      (await resettable.command("describe")).data.properties.controlCalls,
      [],
    );
  } finally {
    await client?.close();
    await host?.close();
  }
}
