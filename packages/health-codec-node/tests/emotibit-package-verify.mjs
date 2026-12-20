/** Executed against installed archives only;the fixture device module imports public package paths. */
import assert from "node:assert/strict";
import { createSocket } from "node:dgram";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
const sender = createSocket("udp4"),
  probe = createSocket("udp4"),
  bind = (s) => new Promise((r) => s.bind(0, "127.0.0.1", r));
await bind(sender);
await bind(probe);
const port = probe.address().port;
await new Promise((r) => probe.close(r));
let host, client;
try {
  const moduleUrl = new URL("./emotibit-devices.mjs", import.meta.url);
  moduleUrl.searchParams.set("localPort", String(port));
  moduleUrl.searchParams.set("remotePort", String(sender.address().port));
  host = await startHealthDemoWorker({
    moduleUrl,
    ownerId: "fixture-owner",
    deviceIds: ["sensor"],
    allowedOrigins: [],
    sockets: false,
  });
  client = await connectHealthServer(host.url, { token: host.token });
  const sensor = await client.start("sensor"),
    raw = "4294967295,65535,3,PI,1,100,1,nan,3\n";
  await new Promise((resolve, reject) =>
    sender.send(raw, port, "127.0.0.1", (e) => (e ? reject(e) : resolve())),
  );
  const r = await sensor.getPpg();
  assert.equal(r.status, "ok");
  assert.equal(r.data.ppg[0].tag, "PI");
  assert.equal(r.data.ppg[0].finite[1], 0);
  assert.ok(Number.isNaN(r.data.ppg[0].samples[1]));
  assert.equal(new TextDecoder().decode(r.raw.raw), raw);
} finally {
  await client?.close();
  await host?.close();
  await new Promise((r) => sender.close(r));
}
