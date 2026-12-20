/** Local and installed-archive proof uses actual UDP,module worker,HTTP and only public SDK imports. */
import assert from "node:assert/strict";
import { createSocket } from "node:dgram";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
import { oscMessage, oscBundle } from "./emotibit-osc-fixture.mjs";
export async function verifyEmotiBitOsc(moduleUrl) {
  const sender = createSocket("udp4"),
    probe = createSocket("udp4"),
    bind = (s) =>
      new Promise((resolve, reject) => {
        s.once("error", reject);
        s.bind(0, "127.0.0.1", resolve);
      });
  let host, client;
  try {
    await bind(sender);
    await bind(probe);
    const localPort = probe.address().port;
    await new Promise((r) => probe.close(r));
    moduleUrl.searchParams.set("localPort", String(localPort));
    moduleUrl.searchParams.set("remotePort", String(sender.address().port));
    host = await startHealthDemoWorker({
      moduleUrl,
      ownerId: "fixture-owner",
      deviceIds: ["sensor"],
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
    const sensor = await client.start("sensor"),
      bytes = oscBundle(
        [
          oscMessage("/EmotiBit/0/PPG:IR", [1.25, NaN, -0]),
          oscMessage("/future", [9]),
        ],
        0xfedcba9876543210n,
      );
    await new Promise((resolve, reject) =>
      sender.send(bytes, localPort, "127.0.0.1", (e) =>
        e ? reject(e) : resolve(),
      ),
    );
    const r = await sensor.getPpg();
    assert.equal(r.status, "ok");
    assert.ok(r.data.ppg[0].samples instanceof Float32Array);
    assert.equal(Number.isNaN(r.data.ppg[0].samples[1]), true);
    assert.equal(Object.is(r.data.ppg[0].samples[2], -0), true);
    assert.deepEqual([...r.data.ppg[0].finite], [1, 0, 1]);
    assert.equal(r.data.ppg[0].metadata.units, "raw units");
    assert.equal(r.data.ppg[0].metadata.nominal_srate, 25);
    assert.equal(r.data.ppg[0].raw.bundleTimeTags[0], 0xfedcba9876543210n);
    assert.equal(r.data.ppg[0].clock, "native-sensor-clock-not-forwarded");
    assert.deepEqual(r.raw.raw, new Uint8Array(bytes));
    assert.equal(r.raw.messages[1].address, "/future");
    assert.equal(r.raw.source.targetUserId, "fixture-owner");
    assert.equal("header" in r.data.ppg[0], false);
  } finally {
    await client?.close();
    await host?.close();
    try {
      await new Promise((r) => sender.close(r));
    } catch {}
    try {
      await new Promise((r) => probe.close(r));
    } catch {}
  }
}
