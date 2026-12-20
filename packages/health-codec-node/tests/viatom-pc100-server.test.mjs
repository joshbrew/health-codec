import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "PC100 pressure/oxygen/variable PPG/native module data and explicit owner control receipts survive authenticated acquisition-worker HTTP",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/viatom-pc100-server.mjs",
          import.meta.url,
        ),
        ownerId: "fixture-owner",
        deviceIds: ["live", "controls"],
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
      const live = await client.start("live"),
        profile = (await live.getProfile()).data.profile;
      assert.equal(profile.sdkModelId, 17);
      assert.equal(profile.info.softwareVersion, "A.B");
      assert.equal(profile.automaticMeasurementStart, false);
      assert.ok(profile.responses[0].raw instanceof Uint8Array);
      const b = await live.getBloodPressure();
      assert.equal(b.data.bloodPressure.systolicRaw, 32767);
      assert.equal(b.data.bloodPressure.pressureUnit, "unestablished");
      assert.equal(b.raw.source.targetUserId, "fixture-owner");
      assert.equal(b.raw.clockBasis, "host-receipt");
      assert.equal(
        (await live.getOxygenSaturation()).data.oxygenSaturation.parameters
          .pulseRate,
        65535,
      );
      const w = (await live.getPpg()).data.ppg;
      assert.equal(w.samples.length, 7);
      assert.deepEqual([...w.sourceSamples], [255, 128, 0, 127, 1, 254, 253]);
      assert.ok(w.samples instanceof Uint8Array);
      assert.equal(w.continuity, "not-established");
      const e = await live.getEvents();
      assert.equal(e.raw.data.module, "glucose");
      assert.equal(e.raw.data.sdkTypeRaw, 8);
      assert.equal(e.raw.data.units, "unestablished");
      const controls = await client.start("controls"),
        receipts = (await controls.getProfile()).data.profile;
      assert.equal(receipts.unit.data.valueRaw, 255);
      assert.equal(receipts.start.data.state, "start-report");
      assert.equal(receipts.stop.data.state, "end-report");
      assert.ok(receipts.stop.frame.raw instanceof Uint8Array);
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
