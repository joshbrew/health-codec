import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
import { connectMoticonUdp, MoticonError } from "health-codec/local/moticon";
import { connectEmotiBitOsc } from "health-codec/local/emotibit";
import { source, layout, datagramPort } from "./fixtures/moticon.mjs";
export async function verifyMoticon() {
  const port = datagramPort(),
    owner = await connectEmotiBitOsc({ source, openDatagrams: () => port });
  try {
    await assert.rejects(
      connectMoticonUdp({ source, layout, openDatagrams: () => port }),
      (e) => e instanceof MoticonError && e.code === "ownership",
    );
    assert.equal(port.closed, false);
  } finally {
    await owner.close();
  }
  const host = await startHealthDemoWorker({
    moduleUrl: new URL("./moticon-server-fixture.mjs", import.meta.url),
    ownerId: "fixture-owner",
    deviceIds: ["live", "recording"],
    allowedOrigins: [],
    sockets: false,
  });
  let client, live, recording;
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
    live = await client.start("live", {
      source: { targetUserId: "other" },
      layout: { columns: [] },
      udp: { localPort: 9999 },
    });
    const f = await live.getForce();
    assert.equal(f.status, "ok");
    assert.equal(f.raw.source.targetUserId, "fixture-owner");
    assert.equal(f.data.force.channels[0].values[0], 120);
    assert.equal(f.data.force.clock.unit, "native-unspecified");
    assert.equal(f.raw.batch.rawDatagram.length, 11);
    assert.ok(f.data.force.channels[0].values instanceof Float64Array);
    recording = await client.start("recording", { path: "not-a-host-path" });
    const p = await recording.getPressure();
    assert.equal(p.status, "ok");
    assert.ok(Number.isNaN(p.data.pressure.channels[0].values[1]));
    assert.equal(p.data.pressure.channels[1].present[0], 0);
    assert.equal(p.raw.batch.events[0].label, "heel strike");
    return {
      workerHttp: true,
      actualUdp: true,
      incrementalTextFile: true,
      exactNativeValues: true,
      pinnedHostSelection: true,
      sharedDatagramOwnership: true,
      optionalBackends: 0,
      physicalHardware: false,
    };
  } finally {
    await live?.disconnect();
    await recording?.disconnect();
    await client?.close();
    await host.close();
  }
}
