/** Fresh installed-archive proof;all SDK/protocol imports use public selected package paths. */
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import {
  startEmotiBitFirmware,
  firmwarePacket,
} from "./emotibit-firmware-fixture.mjs";
const f = await startEmotiBitFirmware();
let host, client;
try {
  const moduleUrl = new URL("./emotibit-wifi-devices.mjs", import.meta.url);
  moduleUrl.searchParams.set("advertisingPort", String(f.advertisingPort));
  host = await startHealthDemoWorker({
    moduleUrl,
    ownerId: "fixture-owner",
    deviceIds: ["sensor"],
    allowedOrigins: [],
    sockets: false,
  });
  client = await connectHealthServer(host.url, { token: host.token });
  const sensor = await client.start("sensor"),
    raw = firmwarePacket("PI", ["1", "nan", "3"], 65535);
  await f.sendData(raw);
  const p = await sensor.getPpg();
  assert.equal(p.status, "ok");
  assert.equal(p.data.ppg[0].finite[1], 0);
  assert.equal(new TextDecoder().decode(p.raw.raw), raw);
  const r = await sensor.command("setPower", { mode: "low" });
  assert.equal(r.status, "ok");
  assert.equal(r.data.data.acknowledged, false);
  assert.equal(r.data.data.tag, "ML");
  await assert.rejects(
    sensor.command("startRecording", { name: "not-allowed" }),
    (e) => e.code === "forbidden",
  );
} finally {
  await client?.close();
  await host?.close();
  await f.close();
}
