import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "Poctor passive analytes,Lo/Hi vs SDK fallback,minute-civil/source fields and raw UTF8 failures survive authenticated acquisition-worker HTTP",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/viatom-poctor-server.mjs",
          import.meta.url,
        ),
        ownerId: "fixture-owner",
        deviceIds: ["meter"],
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
      const meter = await client.start("meter"),
        profile = (await meter.getProfile()).data.profile;
      assert.equal(profile.sdkModelId, 79);
      assert.equal(profile.mode, "passive-zero-write");
      assert.equal(profile.identity, "selected-link-no-native-identity");
      const g = await meter.getGlucose();
      assert.equal(g.data.glucose.value, 12.3);
      assert.equal(g.data.glucose.unit, "mmol/L");
      assert.equal(g.data.glucose.clock.year, 2026);
      assert.equal(g.data.glucose.clock.second, undefined);
      assert.equal(g.raw.source.targetUserId, "fixture-owner");
      assert.equal(g.raw.clockBasis, "host-receipt");
      assert.ok(g.raw.frame.raw instanceof Uint8Array);
      const u = (await meter.getEvents()).raw.data,
        k = (await meter.getEvents()).raw.data;
      assert.equal(u.analyte, "uric-acid");
      assert.equal(u.unit, "µmol/L");
      assert.equal(u.value, 456);
      assert.equal(k.analyte, "ketone");
      assert.equal(k.value, 23.4);
      const low = (await meter.getGlucose()).data.glucose;
      assert.equal(low.limit, "low");
      assert.equal(low.value, null);
      assert.equal(low.sdk.result, 1);
      assert.deepEqual(low.sdk.fallbackFields, ["result"]);
      const bad = (await meter.getEvents()).raw.data;
      assert.equal(bad.kind, "opaque-record");
      assert.equal(bad.reason, "invalid-utf8");
      assert.ok(bad.raw instanceof Uint8Array);
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
