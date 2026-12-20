import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "PC68 live voltage/probe/raw data and complete native stored acquisition work across a worker/authenticated HTTP session",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/viatom-pc68-server.mjs",
          import.meta.url,
        ),
        ownerId: "fixture-owner",
        deviceIds: ["live", "stored"],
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
      const d = await client.start("live");
      assert.equal(
        (await d.getProfile()).data.profile.info.versionEncoding,
        "hex-nibble-text",
      );
      const s = await d.getOxygenSaturation();
      assert.equal(s.data.oxygenSaturation.parameters.voltageVolts, 3.1);
      assert.equal(s.data.oxygenSaturation.parameters.checkProbe, true);
      assert.equal(s.raw.frame.family, "pc68");
      assert.ok(s.raw.frame.raw instanceof Uint8Array);
      const hr = await d.getHeartRate();
      assert.ok(hr.data.heartRate.values instanceof Uint16Array);
      assert.deepEqual([...hr.data.heartRate.values], [78]);
      assert.deepEqual(
        [...(await d.getPpg()).data.ppg.sourceSamples],
        [255, 128, 127, 0, 3],
      );
      assert.equal((await d.getEvents()).raw.data.waveEnabled, true);
      const stored = await client.start("stored");
      assert.equal((await stored.getProfile()).data.profile.records, 3);
      const r = await stored.getOxygenSaturation();
      assert.deepEqual([...r.data.oxygenSaturation.values], [98]);
      assert.ok(r.raw.block.raw instanceof Uint8Array);
      const pulse = await stored.getHeartRate();
      assert.ok(pulse.data.heartRate.values instanceof Uint8Array);
      assert.deepEqual([...pulse.data.heartRate.values], [255]);
      assert.equal(pulse.data.heartRate.cadence, "not-established");
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
