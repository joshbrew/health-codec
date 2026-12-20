import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
test(
  "ResMed STR settings,summaries,duplicate channels and original EDF arrays/source survive acquisition-worker HTTP",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL("./fixtures/resmed-str-server.mjs", import.meta.url),
        ownerId: "synthetic-owner",
        deviceIds: ["pap"],
        allowedOrigins: [],
        sockets: false,
      });
      client = await connectHealthServer(host.url, { token: host.token });
      const pap = await client.start("pap"),
        r = await pap.getProfile();
      assert.equal(r.status, "ok");
      assert.equal(
        r.data.profile.representation,
        "vendor-record-summary-not-waveform",
      );
      assert.ok(r.data.profile.settings.mode[0].digital instanceof Int16Array);
      assert.equal(r.data.profile.settings.mode[0].digital[0], 11);
      assert.deepEqual(
        r.data.profile.settings.maximumPressureSupport.map((s) => s.digital[0]),
        [7, 9],
      );
      assert.ok(
        r.data.profile.summary.respiration.leakMedian[0].physical instanceof
          Float64Array,
      );
      assert.equal(
        r.data.profile.summary.respiration.leakMedian[0].physical[0],
        60,
      );
      assert.equal(
        r.data.profile.summary.respiration.leakMedian[0].signal.unit,
        "L/s",
      );
      assert.deepEqual(
        [...r.data.profile.mask.fields.on[0].digital],
        [-1, 0, 1441],
      );
      assert.ok(r.data.profile.unmapped[0].raw instanceof Uint8Array);
      assert.equal(
        r.raw.source.connectionId,
        JSON.stringify(["selected-card", "STR.edf"]),
      );
      assert.equal(r.raw.source.targetUserId, "synthetic-owner");
      assert.equal(r.raw.source.deviceId, "host-selected-pap");
      assert.equal(r.raw.raw.header.startTime, "10.22.33");
      assert.equal(r.raw.raw.header.signals.length, 9);
      assert.equal(r.raw.raw.record.index, 0);
      assert.ok(r.raw.raw.record.signals[0].digital instanceof Int16Array);
      const p = await pap.getPressure();
      assert.equal(p.data.pressure.recordIndex, 1);
      assert.equal(p.data.pressure.fields.maskPressure95[0].physical[0], 14);
      assert.equal(p.raw.done, true);
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
