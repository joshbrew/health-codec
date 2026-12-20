import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import {encodeHealthWire} from 'health-codec/rpc/wire';
export async function verifyUnisens(path) {
  const moduleUrl = new URL("./unisens-server-fixture.mjs", import.meta.url);
  moduleUrl.searchParams.set("directory", pathToFileURL(path).href);
  const host = await startHealthDemoWorker({
    moduleUrl,
    ownerId: "fixture-owner",
    deviceIds: ["recording"],
    allowedOrigins: [],
    sockets: false,
  });
  let client, device;
  try {
    assert.equal((await fetch(host.url,{method:'POST',body:encodeHealthWire({operation:'describe'})})).status,401);
    client = await connectHealthServer(host.url, { token: host.token });
    device = await client.start("recording", {
      path: "forged",
      source: { targetUserId: "forged" },
    });
    const eeg = await device.getEcg();
    assert.equal(eeg.status, "ok");
    assert(eeg.data.ecg.channels[0].digital instanceof Int16Array);
    assert.equal(eeg.raw.source.targetUserId, "fixture-owner");
    assert(eeg.raw.block.raw instanceof Uint8Array);
    const v = await device.getHeartRate();
    assert.equal(v.data.heartRate.channels[0].digital[0], 9223372036854775807n);
    assert.equal(v.data.heartRate.sampleStamps[0], 9007199254740993n);
    const events = [];
    for await (const result of device.stream("events")) {
      assert.equal(result.status, "ok");
      events.push(...result.data.events.data.events);
    }
    assert.equal(events.length, 2);
    assert.equal(events[0].clock.value, "1.25");
    assert.equal(events[1].clock.index, 9007199254740993n);
    await device.disconnect();
    return {
      workerHttp: true,
      pinnedDirectory: true,
      exactIntegerSignals: true,
      canonicalEvents: true,
      finiteStreams: true,
      optionalBackends: 0,
      realSensorExport: false,
    };
  } finally {
    await device?.disconnect();
    await client?.close();
    await host.close();
  }
}
