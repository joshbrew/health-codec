import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "../src/server.mjs";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
import {
  startEmotiBitFirmware,
  firmwarePacket,
} from "./emotibit-firmware-fixture.mjs";
test(
  "direct EmotiBit pairing/control/keepalive in module worker → authenticated common HTTP keeps native data and explicit command receipts",
  { timeout: 15000 },
  async (t) => {
    const f = await startEmotiBitFirmware();
    t.after(() => f.close());
    const moduleUrl = new URL(
      "./emotibit-wifi-server-fixture.mjs",
      import.meta.url,
    );
    moduleUrl.searchParams.set("advertisingPort", String(f.advertisingPort));
    const host = await startHealthDemoWorker({
      moduleUrl,
      ownerId: "fixture-owner",
      deviceIds: ["sensor"],
      allowedOrigins: [],
      sockets: false,
    });
    t.after(() => host.close());
    assert.equal(
      (
        await fetch(host.url, {
          method: "POST",
          body: encodeHealthWire({ operation: "describe" }),
        })
      ).status,
      401,
    );
    const client = await connectHealthServer(host.url, { token: host.token });
    t.after(() => client.close());
    const sensor = await client.start("sensor");
    const raw = firmwarePacket("PI", ["100", "nan", "102"], 65535);
    await f.sendData(raw);
    const r = await sensor.getPpg();
    assert.equal(r.status, "ok");
    assert.deepEqual([...r.data.ppg[0].finite], [1, 0, 1]);
    assert.equal(new TextDecoder().decode(r.raw.raw), raw);
    assert.equal(r.raw.source.targetUserId, "fixture-owner");
    const reply = await sensor.command("setPower", { mode: "low" });
    assert.equal(reply.status, "ok");
    assert.equal(reply.data.data.tag, "ML");
    assert.equal(reply.data.data.acknowledged, false);
    await assert.rejects(
      sensor.command("startRecording", { name: "forbidden" }),
      (e) => e.code === "forbidden",
    );
    assert.ok(!f.commands.some((c) => c.tag === "RB"));
    await f.sendData(firmwarePacket("RD", ["TL", "TU"], 17));
    const event = await sensor.getEvents();
    assert.equal(event.status, "ok");
    assert.equal(event.data.events[0].code.value, "RD");
    const end = Date.now() + 1000;
    while (!f.dataReplies.length && Date.now() < end)
      await new Promise((r) => setTimeout(r, 5));
    assert.equal(f.dataReplies.length, 1);
    assert.match(f.dataReplies[0].raw, /,AK,1,100,17,RD\n$/);
    await client.close();
    await host.close();
  },
);
