import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:net";
import { startHealthDemoWorker } from "../src/server.mjs";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeMllp } from "health-codec/clinical/hl7-v2";
import {
  pcdWaveformClock,
  selectPcdMetrics,
} from "health-codec/clinical/ihe-pcd";
import { waveform } from "../../health-codec/tests/fixtures/pcd.mjs";
test(
  "real PCD TCP→worker HTTP→browser-compatible client retains raw bytes,channel metadata and native selectors",
  { timeout: 15000 },
  async (t) => {
    const sockets = new Set(),
      server = createServer((s) => {
        sockets.add(s);
        s.on("error", () => {});
        s.once("close", () => sockets.delete(s));
        s.end(encodeMllp(waveform()));
      });
    await new Promise((r) => server.listen(0, "127.0.0.1", r));
    let host, client;
    t.after(async () => {
      try {
        await client?.close();
      } finally {
        await host?.close();
        for (const s of sockets) s.destroy();
        await new Promise((r) => server.close(r));
      }
    });
    const url = new URL("./pcd-server-fixture.mjs", import.meta.url);
    url.searchParams.set("port", String(server.address().port));
    host = await startHealthDemoWorker({
      moduleUrl: url,
      ownerId: "synthetic-owner",
      deviceIds: ["feed"],
      allowedOrigins: [],
      sockets: false,
    });
    client = await connectHealthServer(host.url, { token: host.token });
    const feed = await client.start("feed"),
      result = await feed.getEvents();
    assert.equal(result.status, "ok");
    const report = result.data.events;
    assert.ok(report.message.raw instanceof Uint8Array);
    assert.equal(report.waveforms[0].samples[0], "-0");
    assert.equal(
      pcdWaveformClock(report, report.waveforms[0]).status,
      "resolved",
    );
    const selected = selectPcdMetrics(report, {
      ecg: { type: "NA", code: { identifier: "131329", codingSystem: "MDC" } },
    });
    assert.equal(selected.ecg[0].value.value.samples.length, 2);
  },
);
