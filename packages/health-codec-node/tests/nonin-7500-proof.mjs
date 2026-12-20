import assert from "node:assert/strict";
import { createServer } from "node:net";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
/** Targeted test and actual offline installed-archive proof. Synthetic byte producer, no vendor runtime. */
export async function verifyNonin7500() {
  const results = [];
  for (const model of ["7500", "7500FO"]) {
    const sockets = new Set();
    let writes = 0,
      host,
      client;
    const header = "Model " + model + " synthetic calendar:uninterpreted\r\n";
    const server = createServer((socket) => {
      sockets.add(socket);
      socket.on("error", () => {});
      socket.on("close", () => sockets.delete(socket));
      socket.on("data", (b) => (writes += b.length));
      const payload =
        header + "SPO2=098 HR=072\r\nSPO2=--- HR=???\r\nSPO2=000 HR=000 *\r\n";
      socket.write(payload.slice(0, 7));
      setImmediate(() => {
        if (!socket.destroyed) socket.write(payload.slice(7));
      });
    });
    try {
      await new Promise((r, j) => {
        server.once("error", j);
        server.listen(0, "127.0.0.1", r);
      });
      const moduleUrl = new URL(
        "./nonin-7500-server-fixture.mjs",
        import.meta.url,
      );
      moduleUrl.searchParams.set("port", String(server.address().port));
      moduleUrl.searchParams.set("model", model);
      host = await startHealthDemoWorker({
        moduleUrl,
        ownerId: "fixture-owner",
        deviceIds: ["monitor"],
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
      const monitor = await client.start("monitor");
      const hr = await monitor.getHeartRate();
      assert.equal(hr.status, "ok");
      assert.equal(hr.data.heartRate.value, 72);
      assert.equal(hr.data.heartRate.validity, "not-transmitted");
      assert.equal(hr.raw.receivedPacketIndex, 1);
      assert.equal(hr.raw.packet.model, model);
      assert.equal(hr.raw.diagnostics.textLines, 1);
      assert.equal(
        new TextDecoder().decode(hr.raw.packet.raw),
        "SPO2=098 HR=072\r\n",
      );
      const spo2 = await monitor.getOxygenSaturation();
      assert.equal(spo2.data.oxygenSaturation.value, undefined);
      assert.equal(spo2.data.oxygenSaturation.token, "---");
      const marker = await monitor.getEvents();
      assert.equal(marker.data.events[0].code.value, "event-marker");
      assert.equal(marker.data.events[0].clock.kind, "sample");
      assert.equal(marker.data.events[0].clock.index, 3);
      assert.equal(marker.raw.packet.pulseRate.value, 0);
      assert.equal(marker.raw.packet.pulseRate.inDocumentedRange, false);
      assert.equal("missing" in marker.raw.packet.pulseRate, false);
      assert.equal((await monitor.getPpg()).status, "unsupported");
      assert.equal(writes, 0);
      results.push({ model, typed: true, wire: true, readOnly: true });
    } finally {
      await client?.close();
      await host?.close();
      for (const socket of sockets) socket.destroy();
      if (server.listening) await new Promise((r) => server.close(r));
    }
  }
  return results;
}
