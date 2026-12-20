import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "Bioland passive/native glucose,no-data,clock-bearing requests and raw minute-civil/source data survive authenticated acquisition-worker HTTP",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/viatom-bioland-server.mjs",
          import.meta.url,
        ),
        ownerId: "fixture-owner",
        deviceIds: ["live", "request"],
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
      assert.equal(profile.sdkModelId, 82);
      assert.equal(profile.info.sdkVersion, "2.5.5");
      assert.equal(profile.info.serial, null);
      assert.ok(profile.info.serialBytes instanceof Uint8Array);
      assert.equal(profile.startupInfoClock.year, 2024);
      assert.equal(profile.automaticClockGeneration, false);
      const r = await live.getGlucose();
      assert.equal(r.data.glucose.valueMgDl, 707);
      assert.equal(r.data.glucose.documentedBoundary, "hi-marker");
      assert.equal(r.data.glucose.clockBasis, "device-civil-minute");
      assert.equal(r.data.glucose.second, undefined);
      assert.equal(r.raw.source.targetUserId, "fixture-owner");
      assert.equal(r.raw.clockBasis, "host-receipt");
      assert.ok(r.raw.frame.raw instanceof Uint8Array);
      const empty = (await live.getGlucose()).data.glucose;
      assert.equal(empty.kind, "no-data");
      assert.deepEqual([...empty.raw], [255]);
      assert.equal((await live.getEvents()).raw.data.valueRaw, 5);
      const requested = await client.start("request"),
        result = (await requested.getProfile()).data.profile;
      assert.equal(result.reading.data.kind, "no-data");
      assert.equal(result.correlation, "host-request-window");
      assert.ok(result.request instanceof Uint8Array);
      assert.deepEqual(
        [...result.request.slice(3, -1)],
        [24, 2, 29, 23, 59, 58],
      );
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
