import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "TMSi SDK SampleData and complex impedance travel through the existing authenticated acquisition worker",
  { timeout: 15000 },
  async () => {
    const host = await startHealthDemoWorker({
      moduleUrl: new URL("./tmsi-sdk-server-fixture.mjs", import.meta.url),
      ownerId: "fixture-owner",
      deviceIds: ["board", "impedance"],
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
      const b = await client.start("board"),
        p = await b.getProfile();
      assert.equal(p.data.profile.serialNumber, 4294967295);
      const r = await b.getEeg();
      assert.equal(r.status, "ok");
      assert.equal(r.raw.source.targetUserId, "fixture-owner");
      assert.equal(r.raw.rows[3][3], 16777217);
      assert.ok(r.data.eeg.channels[0].values instanceof Float64Array);
      assert.equal(r.data.eeg.channels[0].sampleRateHz, 1000);
      assert.equal(r.raw.sampleData.num_samples_per_sample_set, 5);
      assert.ok(Object.is(r.raw.rows[0][0], -0));
      await assert.rejects(
        b.command("setSamplingRate", { rate: 1 }),
        (e) => e.code === "forbidden",
      );
      await b.disconnect();
      const imp = await client.start("impedance"),
        value = await imp.command("getImpedance", {});
      assert.equal(value.status, "ok");
      assert.equal(value.data.impedance.model, "apex");
      assert.equal(
        value.data.impedance.channels[0].channel.imaginaryUnit,
        "native-im",
      );
      assert.ok(value.data.impedance.channels[0].real instanceof Float64Array);
      assert.equal(typeof value.data.receivedTimeNs, "bigint");
      await imp.disconnect();
    } finally {
      await client?.close();
      await host.close();
    }
  },
);
