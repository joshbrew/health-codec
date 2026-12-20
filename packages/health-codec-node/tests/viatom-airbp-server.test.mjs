import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "AirBP passive pressure/results/events and explicit native profile survive worker/authenticated HTTP without SDK backend",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/viatom-airbp-server.mjs",
          import.meta.url,
        ),
        ownerId: "fixture-owner",
        deviceIds: ["cuff"],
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
      const d = await client.start("cuff");
      assert.equal(
        (await d.getProfile()).data.profile.automaticClockSync,
        false,
      );
      const p = await d.getPressure();
      assert.equal(p.data.pressure.valueMmHg, 125.75);
      assert.equal(p.raw.frame.family, "airbp");
      assert.ok(p.raw.frame.raw instanceof Uint8Array);
      const b = await d.getBloodPressure();
      assert.equal(b.data.bloodPressure.systolicRaw, 65535);
      assert.equal(b.raw.data.calendar.valid, true);
      assert.deepEqual(
        [...(await d.getHeartRate()).data.heartRate.values],
        [87],
      );
      const e = await d.getEvents();
      assert.equal(e.raw.data.stateCodeRaw, undefined);
      assert.equal(e.raw.data.codeRaw, 16);
      assert.equal(e.data.events.data.events[0].code.value, 6);
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
