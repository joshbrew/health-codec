import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "SP20 temperature,full oximetry/PPG and concrete model survive separate-worker authenticated HTTP",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/viatom-sp20-server.mjs",
          import.meta.url,
        ),
        ownerId: "fixture-owner",
        deviceIds: ["oximeter"],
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
      const d = await client.start("oximeter"),
        p = (await d.getProfile()).data.profile;
      assert.equal(p.model, "SP-20-WPS");
      assert.equal(p.info.softwareVersion, "A.B.C.D");
      assert.equal(p.infoResponse.family, "sp20");
      const o = await d.getOxygenSaturation();
      assert.equal(o.data.oxygenSaturation.parameters.pulseRate, 65535);
      assert.equal(o.data.oxygenSaturation.parameters.checkProbe, true);
      assert.ok(o.raw.frame.raw instanceof Uint8Array);
      const h = await d.getHeartRate();
      assert.deepEqual([...h.data.heartRate.values], [79]);
      assert.ok(h.data.heartRate.values instanceof Uint16Array);
      const w = await d.getPpg();
      assert.deepEqual([...w.data.ppg.sourceSamples], [255, 128, 0, 1, 127]);
      assert.deepEqual(
        [...w.data.ppg.sdkInvertedSamples],
        [0, 127, 127, 126, 0],
      );
      const t = await d.getTemperature();
      assert.equal(t.data.temperature.value, 46.6);
      assert.equal(t.data.temperature.unit, "°F");
      assert.equal(t.data.temperature.result, "high");
      assert.equal(t.raw.source.targetUserId, "fixture-owner");
      assert.equal((await d.getEvents()).raw.data.kind, "opaque");
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
