import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
test(
  "native BrainAccess ctypes child plus acquisition-worker HTTP preserve raw data and explicit control allowlists",
  { timeout: 15000 },
  async () => {
    const host = await startHealthDemoWorker({
      moduleUrl: new URL(
        "./brainaccess-native-server-fixture.mjs",
        import.meta.url,
      ),
      ownerId: "fixture-owner",
      deviceIds: ["board"],
      allowedOrigins: [],
      sockets: false,
    });
    let client;
    try {
      client = await connectHealthServer(host.url, { token: host.token });
      const b = await client.start("board"),
        r = await b.getEeg();
      assert.equal(r.status, "ok");
      assert.equal(r.raw.source.targetUserId, "fixture-owner");
      assert.equal(r.raw.rows[0][0], 18446744073709551615n);
      assert.ok(r.data.eeg.channels[0].values instanceof Float64Array);
      assert.ok(r.data.eeg.channels[1].values instanceof Float32Array);
      assert.equal(typeof r.raw.receivedTimeNs, "bigint");
      const status = await b.command("getStatus", {});
      assert.equal(status.status, "ok");
      assert.equal(status.data.deviceInfo.serialNumber, 7n);
      const battery = await b.command("getBattery", {});
      assert.equal(battery.data.freshness, "callback-observed");
      const annotations = await b.command("getAnnotations", {
        offset: 1,
        limit: 1,
      });
      assert.equal(annotations.data.records[0].sampleNumber, 7n);
      assert.equal(annotations.data.records[0].annotation.text, null);
      const config = await b.command("getCoreConfig", {});
      assert.equal(config.data.chunkSize, 25n);
      const note = await b.command("annotate", { text: "remote marker" });
      assert.equal(note.data.nativeStatus, 0);
      const paused = await b.command("pause", {});
      assert.equal(paused.data.paused, true);
      const resumed = await b.command("resume", {});
      assert.equal(resumed.data.episode, 1);
      const next = await b.getEeg();
      assert.equal(next.status, "ok");
      assert.equal(next.raw.sequence, 1);
      await assert.rejects(
        b.command("clearAnnotations", {}),
        (e) => e.code === "forbidden",
      );
      await assert.rejects(
        b.command("readLog", {}),
        (e) => e.code === "forbidden",
      );
      await assert.rejects(
        b.command("startUpdate", {}),
        (e) => e.code === "forbidden",
      );
      await b.disconnect();
    } finally {
      await client?.close();
      await host.close();
    }
  },
);
