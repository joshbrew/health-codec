import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "LPM311 new lipids lexicon/grouped reads,source raw records/SDK calculations/local dates and ownership cross authenticated acquisition-worker HTTP",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/viatom-lpm311-server.mjs",
          import.meta.url,
        ),
        ownerId: "fixture-owner",
        deviceIds: ["analyzer"],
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
      const d = await client.start("analyzer"),
        p = (await d.getProfile()).data.profile;
      assert.equal(p.sdkModelId, 78);
      assert.equal(p.integrity, "size-only-no-header-or-checksum");
      const r = await d.getLipids();
      assert.equal(r.data.lipids.reported.cholesterol.value, 200);
      assert.equal(r.data.lipids.sdk.calculatedLdl, 130);
      assert.equal(r.data.lipids.sdk.calculatedCholesterolHdlRatio, 4);
      assert.equal(r.data.lipids.calendar.valid, true);
      assert.equal(
        r.data.lipids.calendar.clockBasis,
        "device-local-civil-unspecified-zone",
      );
      assert.equal(r.raw.source.targetUserId, "fixture-owner");
      assert.equal(r.raw.source.connectionId, "lpm311-fixture");
      assert.ok(r.raw.frame.raw instanceof Uint8Array);
      assert.equal(r.raw.frame.raw.length, 44);
      const e = (await d.getEvents()).raw;
      assert.equal(e.data.unit, null);
      assert.equal(e.data.reported.cholesterol.value, null);
      assert.equal(e.data.sdk.cholesterol, 200);
      const g = await d.getData({ lipids: {} });
      assert.equal(g.data.lipids.reported.cholesterol.sourceMissing, true);
      assert.equal(g.data.lipids.reported.cholesterol.value, null);
      assert.equal(g.data.lipids.sdk.cholesterol, 0);
      assert.equal(g.data.lipids.user, null);
      assert.deepEqual(g.data.lipids.userRaw, Uint8Array.of(255, 65, 0));
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
