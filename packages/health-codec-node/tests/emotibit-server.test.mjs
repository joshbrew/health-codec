import test from "node:test";
import assert from "node:assert/strict";
import { createSocket } from "node:dgram";
import { startHealthDemoWorker } from "../src/server.mjs";
import { connectHealthServer } from "health-codec/api/remote";
test(
  "actual EmotiBit UDP → decoder in worker → authenticated HTTP preserves typed native packets and canonical events",
  { timeout: 15000 },
  async (t) => {
    const sender = createSocket("udp4"),
      probe = createSocket("udp4"),
      bind = (s) => new Promise((r) => s.bind(0, "127.0.0.1", r));
    await bind(sender);
    await bind(probe);
    const localPort = probe.address().port;
    await new Promise((r) => probe.close(r));
    t.after(() => new Promise((r) => sender.close(r)));
    const moduleUrl = new URL("./emotibit-server-fixture.mjs", import.meta.url);
    moduleUrl.searchParams.set("localPort", String(localPort));
    moduleUrl.searchParams.set("remotePort", String(sender.address().port));
    const host = await startHealthDemoWorker({
      moduleUrl,
      ownerId: "fixture-owner",
      deviceIds: ["sensor"],
      allowedOrigins: [],
      sockets: false,
    });
    t.after(() => host.close());
    const client = await connectHealthServer(host.url, { token: host.token });
    t.after(() => client.close());
    const sensor = await client.start("sensor");
    const send = (text) =>
      new Promise((resolve, reject) =>
        sender.send(text, localPort, "127.0.0.1", (e) =>
          e ? reject(e) : resolve(),
        ),
      );
    const raw = "4294967295,65535,3,PI,1,99,100,nan,102\n1,0,1,PG,1,100,200\n";
    await send(raw);
    const p = await sensor.getPpg();
    assert.equal(p.status, "ok");
    assert.equal(p.data.ppg.length, 2);
    assert.ok(p.data.ppg[0].samples instanceof Float64Array);
    assert.ok(Number.isNaN(p.data.ppg[0].samples[1]));
    assert.deepEqual([...p.data.ppg[0].finite], [1, 0, 1]);
    assert.equal(p.raw.packets[0].header.timestamp, 4294967295);
    assert.equal(new TextDecoder().decode(p.raw.raw), raw);
    assert.equal(p.raw.source.targetUserId, "fixture-owner");
    await send("2,1,2,EA,1,100,.1,.2\n");
    assert.deepEqual(
      [...(await sensor.getEda()).data.eda[0].samples],
      [0.1, 0.2],
    );
    await send("3,2,1,UN,1,100,trial-7\n");
    const e = await sensor.getEvents();
    assert.equal(e.data.events[0].code.value, "UN");
    assert.equal(e.raw.packets[0].payload, "trial-7");
    await client.close();
    await host.close();
  },
);
