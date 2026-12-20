import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
test(
  "SAGA native ctypes child and authenticated acquisition worker deliver original words and allowed diagnostics",
  { timeout: 15000 },
  async () => {
    const host = await startHealthDemoWorker({
      moduleUrl: new URL("./tmsi-saga-server-fixture.mjs", import.meta.url),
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
      assert.equal(r.raw.words[3][0], 0xffffffff);
      assert.equal(r.raw.words[1][0], 0x7fc12345);
      assert.equal(r.data.eeg.unit, "device-native");
      assert.equal(typeof r.raw.receivedTimeNs, "bigint");
      const full = await b.command("getFullStatus", {});
      assert.equal(full.data.batteries[0].BatAverageCurrent, -30);
      const sensors = await b.command("getSensors", {});
      assert.equal(sensors.data[0].SensorMetaData.length, 128);
      assert.equal(
        (await b.command("getConfiguration", {})).data.configuration
          .BaseSampleRateHz,
        4000,
      );
      await assert.rejects(
        b.command("setConfiguration", {}),
        (e) => e.code === "forbidden",
      );
      await b.disconnect();
    } finally {
      await client?.close();
      await host.close();
    }
  },
);
