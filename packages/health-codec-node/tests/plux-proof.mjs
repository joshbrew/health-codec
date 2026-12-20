/** Real Python fixture process→module worker→authorized HTTP→canonical wire. No PLUX hardware or vendor SDK is used. */
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
export async function verifyPlux(moduleUrl, pythonPath) {
  moduleUrl.searchParams.set("pythonPath", pythonPath);
  let host, client;
  try {
    host = await startHealthDemoWorker({
      moduleUrl,
      ownerId: "fixture-owner",
      deviceIds: ["sensor"],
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
    const sensor = await client.start("sensor");
    const describe = await sensor.command("describe");
    assert.equal(describe.status, "ok");
    assert.ok(describe.data.sensors instanceof Map);
    assert.equal(
      describe.data.sensors.get(3).characteristics.futureInteger,
      9223372036854775807n,
    );
    assert.deepEqual([...describe.data.sensors.get(9).measurCalib], [0, 255]);
    assert.equal(
      describe.data.sensors.get(3).productionTime.utcOffsetSeconds,
      null,
    );
    await new Promise((r) => setTimeout(r, 20));
    const r = await sensor.getEcg();
    assert.equal(r.status, "ok");
    assert.ok(r.raw.samples instanceof Uint16Array);
    assert.ok(r.raw.sequences instanceof BigUint64Array);
    assert.ok(r.data.ecg.channels[0].updated instanceof Uint8Array);
    assert.deepEqual(
      [...r.data.ecg.channels[0].updated.slice(0, 4)],
      [1, 0, 1, 0],
    );
    assert.equal(
      r.raw.events.find((e) => e.nativeType === "DigInUpdate").timestamp.value,
      9007199254740997n,
    );
    assert.equal(
      r.raw.events.find((e) => e.nativeType === "DigInUpdate").recognized,
      true,
    );
    assert.equal((await sensor.command("getBattery")).data, -1);
    await assert.rejects(sensor.command("reset"));
  } finally {
    await client?.close();
    await host?.close();
  }
}
