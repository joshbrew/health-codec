import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "BP3 live,UID-selected native history,ECG10 and pressure138 retain typed arrays/raw/context across worker/authenticated HTTP",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL("./fixtures/viatom-bp3-server.mjs", import.meta.url),
        ownerId: "fixture-owner",
        deviceIds: ["live", "history", "ecg", "pressure"],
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
        r = await live.getEcg();
      assert.equal(r.data.ecg.documentedSampleRateHz, 125);
      assert.equal(r.raw.frame.family, "bp3");
      assert.equal(r.raw.data.parameter.kind, "bp-ecg-measuring");
      assert.equal((await live.getPressure()).data.pressure.pressureRaw, 65535);
      const history = await client.start("history"),
        bp = await history.getBloodPressure();
      assert.equal(bp.data.bloodPressure.records.length, 1);
      assert.equal(bp.raw.block.records[0].uid, 123);
      assert.equal("raw" in bp.raw.metadata, false);
      assert.equal(bp.data.bloodPressure.records[0].pulseOffsetRaw, 0xfedcba98);
      const ecg = await client.start("ecg");
      assert.deepEqual(
        [...(await ecg.getEcg()).data.ecg.values],
        [-32768, -1, 0, 1, 32767],
      );
      assert.equal(
        (await ecg.getProfile()).data.profile.association,
        "caller-index-context-time-matched",
      );
      const pressure = await client.start("pressure"),
        wave = await pressure.getPressure();
      assert.ok(wave.data.pressure.values instanceof Uint32Array);
      assert.deepEqual(
        [...wave.data.pressure.values],
        [0, 0x80000000, 0xffffffff],
      );
      assert.deepEqual(
        [...wave.data.pressure.sdkSignedValues],
        [0, -2147483648, -1],
      );
      assert.equal(
        (await pressure.getProfile()).data.profile.config.wordBytes,
        4,
      );
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
