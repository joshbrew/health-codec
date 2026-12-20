import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "AOJ live/errors/INFO and complete native history retain source,typed raw arrays and civil dates through authenticated acquisition-worker HTTP",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/viatom-aoj20a-server.mjs",
          import.meta.url,
        ),
        ownerId: "fixture-owner",
        deviceIds: ["live", "history"],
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
      assert.equal(profile.sdkModelId, 18);
      assert.equal(profile.info.sdkVersion, "2.5.5");
      assert.ok(profile.info.raw instanceof Uint8Array);
      const temp = await live.getTemperature();
      assert.equal(temp.data.temperature.valueCelsius, 37);
      assert.equal(temp.raw.source.targetUserId, "fixture-owner");
      assert.equal(temp.raw.clockBasis, "host-receipt");
      assert.ok(temp.raw.frame.raw instanceof Uint8Array);
      assert.equal((await live.getEvents()).data.events.codeRaw, 229);
      const history = await client.start("history"),
        result = (await history.getProfile()).data.profile;
      assert.equal(result.records.length, 2);
      assert.equal(result.records[0].clockBasis, "device-civil-minute");
      assert.equal(result.records[0].second, undefined);
      assert.equal(result.completion, "source-C3-terminator");
      assert.equal(result.source.targetUserId, "fixture-owner");
      assert.ok(result.records[0].raw instanceof Uint8Array);
      assert.ok(result.end.raw instanceof Uint8Array);
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
