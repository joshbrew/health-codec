import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "../src/server.mjs";
import { connectHealthServer } from "health-codec/api/remote";
import { provider } from "./sdc-provider-fixture.mjs";
const python = process.env.HEALTH_CODEC_TEST_SDC_PYTHON;
test(
  "real SDC→owned process→worker HTTP→browser-compatible typed client",
  { skip: !python, timeout: 20000 },
  async (t) => {
    const p = await provider(t),
      url = new URL("./sdc-server-fixture.mjs", import.meta.url);
    url.searchParams.set("python", python);
    url.searchParams.set("provider", p.url);
    const host = await startHealthDemoWorker({
      moduleUrl: url,
      ownerId: "synthetic-owner",
      deviceIds: ["monitor"],
      allowedOrigins: [],
      sockets: false,
    });
    const client = await connectHealthServer(host.url, { token: host.token });
    t.after(async () => {
      try {
        await client.close();
      } finally {
        await host.close();
      }
    });
    const monitor = await client.start("monitor");
    await p.command({ operation: "metric" });
    const hr = await monitor.getHeartRate();
    assert.equal(hr.status, "ok");
    assert.equal(
      hr.data.heartRate[0].elements.MetricValue.attributes.Value,
      "71",
    );
    assert.ok(hr.raw.raw instanceof Uint8Array);
    await p.command({ operation: "wave" });
    const ecg = await monitor.getEcg();
    assert.equal(ecg.status, "ok");
    assert.equal(
      ecg.data.ecg[0].elements.MetricValue.attributes.DeterminationTime,
      "1700000000123",
    );
    assert.deepEqual(ecg.data.ecg[0].elements.MetricValue.attributes.Samples, [
      "-0",
      "0.12345678901234567",
      "2.5",
    ]);
    const events = await monitor.getEvents({ waitMs: 500 });
    assert.equal(events.status, "ok");
    assert.ok(
      events.data.events.some((r) => r.decoded.name === "WaveformStream"),
    );
    assert.equal(
      typeof events.data.events[0].decoded.version.mdibVersion,
      "bigint",
    );
  },
);
