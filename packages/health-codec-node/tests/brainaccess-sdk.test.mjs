import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "owned SDK callback rows/profile travel through the existing authenticated worker HTTP server",
  { timeout: 15000 },
  async () => {
    const host = await startHealthDemoWorker({
      moduleUrl: new URL(
        "./brainaccess-sdk-server-fixture.mjs",
        import.meta.url,
      ),
      ownerId: "fixture-owner",
      deviceIds: ["board"],
      allowedOrigins: [],
      sockets: false,
    });
    let client;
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
      const b = await client.start("board");
      const profile = await b.getProfile();
      assert.equal(
        profile.data.profile.deviceInfo.serialNumber,
        18446744073709551615n,
      );
      const r = await b.getEeg();
      assert.equal(r.status, "ok");
      assert.equal(r.raw.source.targetUserId, "fixture-owner");
      assert.equal(r.raw.rows[0][0], 18446744073709551615n);
      assert.ok(r.data.eeg.channels[0].values instanceof Float64Array);
      assert.ok(r.data.eeg.channels[1].values instanceof Float32Array);
      assert.ok(Number.isNaN(r.raw.rows[1][1]));
      assert.equal(r.raw.rows[6][2], 255);
      assert.equal(r.data.eeg.clock, "host-monotonic-receipt-no-utc");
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
