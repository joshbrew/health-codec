import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "stored PPG native transfer and finite words/raw headers survive authenticated separate-worker HTTP",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/viatom-oxy2-ppg-file-server.mjs",
          import.meta.url,
        ),
        ownerId: "fixture-owner",
        deviceIds: ["ring"],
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
      const ring = await client.start("ring");
      const m = (await ring.getProfile()).data.profile;
      assert.equal(m.profile, "oxy2-sdk139-ppg138");
      assert.equal(m.config.wordBytes, 4);
      assert.equal(m.timeRawSeconds, 0xfedcba98);
      assert.equal(m.sampleRateHz, null);
      const first = await ring.getPpg();
      assert.ok(first.data.ppg.values instanceof Uint32Array);
      assert.ok(first.data.ppg.sdkSignedValues instanceof Int32Array);
      assert.deepEqual([...first.data.ppg.sdkSignedValues], [0, -2147483648]);
      assert.equal(first.raw.source.targetUserId, "fixture-owner");
      assert.ok(first.raw.metadata.header instanceof Uint8Array);
      assert.equal(first.raw.metadata.header.length, 138);
      const last = await ring.getPpg();
      assert.deepEqual([...last.data.ppg.values], [0xffffffff]);
      assert.equal(last.raw.block.done, true);
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
