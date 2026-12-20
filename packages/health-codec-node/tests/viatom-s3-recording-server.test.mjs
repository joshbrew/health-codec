import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "both S3 stored layouts and native file workflows preserve sleep/raw/code/clock data across authenticated worker HTTP",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/viatom-s3-recording-server.mjs",
          import.meta.url,
        ),
        ownerId: "fixture-owner",
        deviceIds: ["header80", "trailer88"],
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
      for (const layout of ["header80", "trailer88"]) {
        const d = await client.start(layout),
          m = (await d.getProfile()).data.profile;
        assert.equal(m.layout, layout);
        assert.equal(m.sdkModelId, 199);
        assert.equal(m.samples, 3);
        assert.equal(m.integrity, "unverified");
        assert.equal(
          m.sourceTimeRaw,
          layout === "trailer88" ? 0xf1234567 : null,
        );
        const s = await d.getSleep();
        assert.ok(s.data.sleep.samples.sleepFlagsRaw instanceof Uint8Array);
        assert.deepEqual([...s.data.sleep.samples.sleepFlagsRaw], [0x21, 0xfe]);
        assert.deepEqual([...s.data.sleep.samples.motionSdk], [2, 126]);
        assert.equal(s.data.sleep.summary.startTimestampRaw, 0x80000000);
        assert.equal(s.raw.source.targetUserId, "fixture-owner");
        assert.ok(s.raw.metadata.header instanceof Uint8Array);
        assert.equal(
          s.raw.metadata.header.length,
          layout === "header80" ? 80 : 10,
        );
        assert.equal(s.raw.block.data.validity, "not-specified");
        assert.deepEqual(
          [...(await d.getHeartRate()).data.heartRate.values],
          [0],
        );
      }
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
